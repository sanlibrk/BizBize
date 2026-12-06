import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter/painting.dart';
import 'package:flutter/services.dart';
import 'package:geolocator/geolocator.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:uuid/uuid.dart';

import 'api.dart';
import 'demo.dart';

class BizModel extends ChangeNotifier {
  BizModel(this.api) {
    api.onExpired = _forget;
  }
  final Api api;
  static const _demoKey = 'bizbize.flutter.demo.v1';
  static const _consentKey = 'bizbize.flutter.location.v1';
  static const _uuid = Uuid();
  static const _android = MethodChannel('bizbize/android');
  static String newId() => _uuid.v4();
  Json? session;
  Json data = {};
  bool ready = false, demo = false, foreground = true;
  bool _refreshing = false, _pendingRefresh = false, _closed = false;
  int _epoch = 0, _gpsEpoch = 0;
  Timer? _poll;
  StreamSubscription<Position>? _gps;
  Json? _consent;
  String sync = 'Bağlanıyor', notice = '';
  final _photos = <String, Future<Uint8List>>{};
  Json? get user => session?['user'] as Json?;
  String get userId => demo ? demoUser : (user?['id'] as String? ?? '');
  bool get verified => user?['emailVerified'] == true;
  Rows get members => rows(data, 'members');
  Rows get memories => rows(data, 'memories');
  Rows get messages => rows(data, 'messages');
  Rows get locations => rows(data, 'locations');
  String? get coupleId {
    for (final member in members) {
      if (member['user_id'] == userId) return member['couple_id'] as String?;
    }
    return null;
  }

  bool get sharing =>
      _consent != null ||
      locations.any((e) => e['user_id'] == userId && e['sharing'] == true);
  bool get backgroundSharing => _consent?['background'] == true;
  void signal() {
    if (!_closed) notifyListeners();
  }

  void _clearPhotos() {
    _photos.clear();
    final cache = PaintingBinding.instance.imageCache;
    cache.clear();
    cache.clearLiveImages();
  }

  Future<void> initialize() async {
    try {
      if (api.configured) {
        await api.restore();
        if (api.token != null) await _session(await api.get('/v1/auth/me'));
      }
    } catch (e) {
      if (e is! ApiError || e.status != 401) notice = e.toString();
    } finally {
      ready = true;
      signal();
    }
  }

  Future<void> _session(Json value) async {
    if (user?['id'] != (value['user'] as Json?)?['id']) {
      _epoch++;
      _clearPhotos();
      data = {};
    }
    session = value;
    notice = '';
    signal();
    _poll?.cancel();
    if (verified) {
      _poll = Timer.periodic(
        Duration(seconds: serverless ? 15 : 3),
        (_) => unawaited(refresh()),
      );
      await refresh();
      await _restoreConsent();
    }
  }

  Future<void> signIn(
    String email,
    String password, {
    required bool signup,
  }) async {
    final value = await api.post('/v1/auth/${signup ? 'register' : 'login'}', {
      'email': email.trim(),
      'password': password,
      if (signup) 'terms_version': '2026-11-10',
    }, anonymous: true);
    await api.accept(value['token'] as String?);
    await _session(value);
  }

  Future<void> verify(String code) async {
    await api.post('/v1/auth/verify', {'code': code});
    await _session(await api.get('/v1/auth/me'));
  }

  Future<void> resend() async => api.post('/v1/auth/resend', {});
  Future<String> delivery() async =>
      val(await api.get('/v1/auth/verification-status'), 'delivery');
  Future<void> forgot(String email) async {
    await api.post('/v1/auth/forgot', {'email': email.trim()}, anonymous: true);
    if (serverless) {
      // The pilot flushes queued SMTP events from this same-origin route.
      try {
        await api.post('/v1/auth/mail-delivery', {}, anonymous: true);
      } catch (_) {}
    }
  }

  Future<void> password(
    String password, {
    String? current,
    String? code,
    String? email,
  }) async {
    if (email != null) {
      await api.post('/v1/auth/reset', {
        'email': email.trim(),
        'code': code,
        'password': password,
      }, anonymous: true);
    } else {
      await api.post('/v1/auth/password', {
        'password': password,
        'current_password': current,
      });
      await _forget();
    }
  }

  Future<void> _forget() async {
    _epoch++;
    _poll?.cancel();
    _clearPhotos();
    data = {};
    session = null;
    signal();
    try {
      await haltTracking();
    } finally {
      await api.clear();
    }
  }

  Future<void> exit() async {
    if (demo) {
      _epoch++;
      demo = false;
      data = {};
      notice = '';
      signal();
      return;
    }
    try {
      if (sharing) await stopSharing();
      await api.post('/v1/auth/logout', {});
    } finally {
      await _forget();
    }
  }

  Future<void> refresh() async {
    if (demo || !verified || !foreground || _closed) return;
    if (_refreshing) {
      _pendingRefresh = true;
      return;
    }
    _refreshing = true;
    final epoch = _epoch;
    try {
      do {
        _pendingRefresh = false;
        try {
          final next = await api.get('/v1/shared');
          if (epoch != _epoch || _closed) return;
          final oldPair = coupleId;
          data = next;
          final keep = memories.map((m) => m['id']).toSet();
          _photos.removeWhere((id, _) => !keep.contains(id));
          if (oldPair != null && (oldPair != coupleId || members.length != 2)) {
            unawaited(
              haltTracking().catchError((Object error) {
                notice = error.toString();
                signal();
              }),
            );
          }
          sync = 'Sunucuyla eşitlendi';
        } catch (_) {
          if (epoch == _epoch) sync = 'Bağlantı yok · son veriler';
        }
        if (epoch == _epoch) signal();
      } while (_pendingRefresh && epoch == _epoch && foreground && !_closed);
    } finally {
      _refreshing = false;
      if (_pendingRefresh && epoch != _epoch && !_closed) unawaited(refresh());
    }
  }

  Future<void> openDemo({bool empty = false}) async {
    final prefs = await SharedPreferences.getInstance();
    Json initial = fixture(empty: empty);
    if (!empty) {
      final saved = prefs.getString(_demoKey);
      if (saved != null) {
        try {
          final parsed = jsonDecode(saved) as Json;
          if (rows(parsed, 'members').any((m) => m['user_id'] == demoUser)) {
            initial = parsed;
          }
        } catch (_) {}
      }
    }
    _epoch++;
    demo = true;
    data = initial;
    sync = 'Yerel önizleme';
    notice = '';
    await _saveDemo();
  }

  Future<void> _saveDemo() async {
    assert(demo);
    signal();
    final snapshot = jsonEncode(data);
    try {
      final saved = await (await SharedPreferences.getInstance()).setString(
        _demoKey,
        snapshot,
      );
      if (!saved) throw StateError('depo');
    } catch (_) {
      notice =
          'Önizleme cihazda saklanamadı. Bu oturumda değişikliklerin kullanılabilir.';
      signal();
    }
  }

  Future<void> delete(String password) async {
    if (demo) {
      await (await SharedPreferences.getInstance()).remove(_demoKey);
      await exit();
      return;
    }
    await haltTracking();
    await api.action('deleteAccount', {'password': password});
    await _forget();
  }

  Future<void> disconnect({bool block = false}) async {
    if (demo) {
      await openDemo(empty: true);
      return;
    }
    await haltTracking();
    await api.action(block ? 'blockPartner' : 'disconnectPair');
    _epoch++;
    _clearPhotos();
    data = {};
    signal();
    await refresh();
  }

  Future<String> invite() async {
    final result = await api.action('createInvite');
    await refresh();
    return val(result, 'code');
  }

  Future<void> join(String code) async {
    await api.action('joinPair', {'code': code});
    await refresh();
  }

  Future<void> send(String body, bool task) async {
    body = body.trim();
    if (body.isEmpty || body.length > 2000) {
      throw const ApiError('1–2000 karakterlik bir mesaj yaz.');
    }
    final fields = {
      'id': newId(),
      'body': body,
      'kind': task ? 'task' : 'text',
    };
    if (demo) {
      data['messages'] = [
        ...messages,
        {
          ...fields,
          'author_id': userId,
          'couple_id': coupleId,
          'completed_at': null,
          'memory_id': null,
          'created_at': DateTime.now().toUtc().toIso8601String(),
        },
      ];
      await _saveDemo();
      return;
    }
    await api.action('sendMessage', fields);
    await refresh();
  }

  Future<void> complete(String id) async {
    if (demo) {
      data['messages'] = messages
          .map(
            (m) => m['id'] == id
                ? {
                    ...m,
                    'completed_at': DateTime.now().toUtc().toIso8601String(),
                  }
                : m,
          )
          .toList();
      await _saveDemo();
      return;
    }
    await api.action('completeTask', {'id': id});
    await refresh();
  }

  Future<bool> addMemory({
    required String note,
    required String place,
    required String date,
    required double lat,
    required double lng,
    Uint8List? jpeg,
    String? demoUrl,
    String? taskId,
  }) async {
    final id = newId();
    final fields = {
      'id': id,
      'note': note.trim(),
      'place': place.trim(),
      'happened_on': date,
      'latitude': lat,
      'longitude': lng,
    };
    if (note.trim().isEmpty ||
        note.trim().length > 500 ||
        place.trim().isEmpty ||
        place.trim().length > 120 ||
        !lat.isFinite ||
        lat.abs() > 90 ||
        !lng.isFinite ||
        lng.abs() > 180) {
      throw const ApiError('Not, yer ve geçerli koordinatlar gerekli.');
    }
    final dateValue = DateTime.tryParse(date);
    if (dateValue == null ||
        dateValue.toIso8601String().substring(0, 10) != date) {
      throw const ApiError('Geçerli bir tarih seç.');
    }
    if (jpeg != null && jpeg.length > photoMaxBytes) {
      throw const ApiError('Fotoğraf boyut sınırını aşıyor.');
    }
    if (demo) {
      if (jpeg == null && demoUrl == null) {
        throw const ApiError('Bir fotoğraf seç.');
      }
      data['memories'] = [
        {
          ...fields,
          'author_id': userId,
          'couple_id': coupleId,
          'photo_url': jpeg == null
              ? demoUrl
              : 'data:image/jpeg;base64,${base64Encode(jpeg)}',
          'created_at': DateTime.now().toUtc().toIso8601String(),
        },
        ...memories,
      ]..sort((a, b) => val(b, 'happened_on').compareTo(val(a, 'happened_on')));
      data['messages'] = messages
          .map(
            (m) => m['id'] == taskId
                ? {
                    ...m,
                    'memory_id': id,
                    'completed_at':
                        m['completed_at'] ??
                        DateTime.now().toUtc().toIso8601String(),
                  }
                : m,
          )
          .toList();
      await _saveDemo();
      return false;
    }
    if (jpeg == null) throw const ApiError('Bir fotoğraf seç.');
    await api.action('uploadMemoryPhoto', {
      'id': id,
      'photo_base64': base64Encode(jpeg),
    });
    try {
      final result = await api.action('addMemory', {
        ...fields,
        'task_id': taskId,
      });
      await refresh();
      return result['pending'] == true;
    } catch (_) {
      try {
        await api.action('discardUpload', {'id': id});
      } catch (_) {}
      rethrow;
    }
  }

  Future<void> removeMemory(String id) async {
    if (demo) {
      data['memories'] = memories.where((m) => m['id'] != id).toList();
      data['messages'] = messages
          .map((m) => m['memory_id'] == id ? {...m, 'memory_id': null} : m)
          .toList();
      await _saveDemo();
      return;
    }
    await api.action('deleteMemory', {'id': id});
    _photos.remove(id);
    await refresh();
  }

  Future<Uint8List> photo(String id) {
    final cached = _photos.remove(id);
    if (cached != null) {
      _photos[id] = cached;
      return cached;
    }
    if (_photos.length >= 24) _photos.remove(_photos.keys.first);
    final epoch = _epoch;
    final request = api
        .photo(id)
        .then((bytes) {
          if (epoch != _epoch) {
            throw const ApiError('Fotoğrafa erişim sona erdi.');
          }
          return bytes;
        })
        .catchError((Object e) {
          if (epoch == _epoch) _photos.remove(id);
          throw e;
        });
    _photos[id] = request;
    return request;
  }

  Future<void> setForeground(bool active) async {
    foreground = active;
    if (!backgroundSharing && !active) {
      await _gps?.cancel();
      _gps = null;
    }
    if (active) {
      if (_consent != null && _gps == null) await _startExisting();
      await refresh();
    }
  }

  Future<Position> currentFix() async {
    if (!await Geolocator.isLocationServiceEnabled()) {
      throw const ApiError('Cihaz konum servisi kapalı.');
    }
    var permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) {
      permission = await Geolocator.requestPermission();
    }
    if (permission != LocationPermission.whileInUse &&
        permission != LocationPermission.always) {
      throw const ApiError(
        'Konum izni verilmedi. Android Ayarlar’dan değiştirebilirsin.',
      );
    }
    return Geolocator.getCurrentPosition(
      locationSettings: const LocationSettings(
        accuracy: LocationAccuracy.medium,
        timeLimit: Duration(seconds: 20),
      ),
    );
  }

  Future<String> startSharing(bool background) async {
    if (demo || members.length != 2 || coupleId == null) {
      throw const ApiError('Önce partnerinle eşleş.');
    }
    final fix = await currentFix();
    if (background &&
        await _android.invokeMethod<bool>(
              'requestVisibleLocationNotification',
            ) !=
            true) {
      throw const ApiError(
        'Arka planda paylaşım için Biz Bize bildirimlerine izin ver.',
      );
    }
    await haltTracking();
    final active = await api.action('setLocationSharing', {'enabled': true});
    final version = active['version'] as String?;
    if (version == null || version.isEmpty) {
      throw const ApiError('Sunucudan konum onayı alınamadı.');
    }
    _consent = {
      'user': userId,
      'couple': coupleId,
      'version': version,
      'background': background,
    };
    try {
      await (await SharedPreferences.getInstance()).setString(
        _consentKey,
        jsonEncode(_consent),
      );
      await _publish(fix, _gpsEpoch);
      await _startExisting();
    } catch (_) {
      await stopSharing();
      rethrow;
    }
    signal();
    return background
        ? 'Arka plan paylaşımı açık. Bildirim gösterilir; sıklık Android, pil ve bağlantıya bağlıdır.'
        : 'Konum yalnızca uygulama açıkken paylaşılır.';
  }

  Future<void> _restoreConsent() async {
    final raw = (await SharedPreferences.getInstance()).getString(_consentKey);
    if (raw == null) return;
    try {
      final stored = jsonDecode(raw) as Json;
      if (stored['user'] == userId &&
          stored['couple'] == coupleId &&
          stored['version'] is String &&
          members.length == 2) {
        _consent = stored;
        await _startExisting();
        signal();
        return;
      }
    } catch (_) {}
    await haltTracking();
  }

  Future<void> _startExisting() async {
    final consent = _consent;
    if (consent == null ||
        _gps != null ||
        (!foreground && !backgroundSharing)) {
      return;
    }
    final permission = await Geolocator.checkPermission();
    if (permission != LocationPermission.whileInUse &&
        permission != LocationPermission.always) {
      await stopSharing();
      return;
    }
    final generation = _gpsEpoch;
    _gps =
        Geolocator.getPositionStream(
          locationSettings: AndroidSettings(
            accuracy: LocationAccuracy.medium,
            distanceFilter: backgroundSharing ? 20 : 15,
            intervalDuration: Duration(seconds: backgroundSharing ? 30 : 15),
            foregroundNotificationConfig: backgroundSharing
                ? const ForegroundNotificationConfig(
                    notificationTitle: 'Biz Bize · Konum paylaşımı',
                    notificationText:
                        'Konumun yalnızca eşleştiğin kişiyle paylaşılıyor.',
                    notificationChannelName: 'Biz Bize konum paylaşımı',
                    setOngoing: true,
                  )
                : null,
          ),
        ).listen(
          (fix) {
            unawaited(
              _publish(fix, generation).catchError((Object e) {
                if (generation == _gpsEpoch) {
                  notice = e.toString();
                  signal();
                }
              }),
            );
          },
          onError: (Object e) {
            notice = 'Cihaz konum güncellemesi alınamadı.';
            signal();
          },
        );
  }

  Future<void> _publish(Position fix, int generation) async {
    final consent = _consent;
    if (consent == null ||
        generation != _gpsEpoch ||
        (!foreground && !backgroundSharing)) {
      return;
    }
    final result = await api.action('publishLocation', {
      'couple_id': consent['couple'],
      'version': consent['version'],
      'latitude': fix.latitude,
      'longitude': fix.longitude,
      'accuracy': fix.accuracy,
      'captured_at': fix.timestamp.toUtc().toIso8601String(),
    });
    if (result['accepted'] != true && generation == _gpsEpoch) {
      // A stale timestamp can also be rejected. Re-read shared state before
      // tearing down the local watcher; never advertise this fix as fresh.
      await refresh();
      return;
    }
    await refresh();
  }

  Future<void> haltTracking() async {
    _gpsEpoch++;
    _consent = null;
    final subscription = _gps;
    _gps = null;
    try {
      await subscription?.cancel();
    } finally {
      await (await SharedPreferences.getInstance()).remove(_consentKey);
    }
  }

  Future<void> stopSharing() async {
    var localFailed = false;
    try {
      await haltTracking();
    } catch (_) {
      localFailed = true;
    }
    try {
      await api.action('setLocationSharing', {'enabled': false});
    } catch (_) {
      throw const ApiError(
        'Sunucuda paylaşım kapatılamadı. İnternete bağlanıp tekrar dene.',
      );
    }
    await refresh();
    if (localFailed) {
      throw const ApiError(
        'Sunucuda paylaşım kapandı. Cihaz konum iznini ayarlardan kontrol et.',
      );
    }
  }

  @override
  void dispose() {
    _closed = true;
    _gpsEpoch++;
    _poll?.cancel();
    unawaited(_gps?.cancel());
    api.dispose();
    super.dispose();
  }
}
