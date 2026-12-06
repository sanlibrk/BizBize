import 'dart:convert';
import 'dart:typed_data';

import 'package:bizbize_flutter/api.dart';
import 'package:bizbize_flutter/home.dart';
import 'package:bizbize_flutter/memory_ui.dart';
import 'package:bizbize_flutter/model.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:image/image.dart' as img;
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test(
    'native bearer only attached to authenticated same-origin request',
    () async {
      final requests = <http.Request>[];
      final api = Api(
        base: 'https://example.invalid/',
        client: MockClient((request) async {
          requests.add(request);
          return http.Response('{"accepted":true}', 200);
        }),
      )..token = 'synthetic-native-token';
      await api.post('/v1/auth/forgot', {
        'email': 'test@example.invalid',
      }, anonymous: true);
      await api.action('setLocationSharing', {'enabled': false});
      expect(requests[0].headers['authorization'], isNull);
      expect(
        requests[1].headers['authorization'],
        'Bearer synthetic-native-token',
      );
      expect(requests[1].headers['x-bizbize-client'], 'native');
      expect(
        requests[1].url.toString(),
        'https://example.invalid/v1/actions/setLocationSharing',
      );
      expect(jsonDecode(requests[1].body), {'enabled': false});
      expect(requests[1].followRedirects, isFalse);
      api.dispose();
    },
  );
  test('refuses non-loopback cleartext', () async {
    final api = Api(
      base: 'http://example.invalid',
      client: MockClient((_) async => throw StateError('network access')),
    );
    await expectLater(api.get('/v1/shared'), throwsA(isA<ApiError>()));
    api.dispose();
  });
  test('401 only expires the authenticated session', () async {
    final api = Api(
      base: 'https://example.invalid',
      client: MockClient(
        (_) async =>
            http.Response('{"error":{"message":"Geçersiz oturum."}}', 401),
      ),
    )..token = 'test-token';
    var expires = 0;
    api.onExpired = () async {
      expires++;
    };
    await expectLater(
      api.post('/v1/auth/login', {}, anonymous: true),
      throwsA(isA<ApiError>()),
    );
    expect(expires, 0);
    await expectLater(api.get('/v1/shared'), throwsA(isA<ApiError>()));
    expect(expires, 1);
    api.dispose();
  });
  test('restore and forget securely, not from demo storage', () async {
    FlutterSecureStorage.setMockInitialValues({});
    final api = Api(base: 'https://example.invalid');
    await api.accept('synthetic-A');
    final next = Api(base: 'https://example.invalid');
    await next.restore();
    expect(next.token, 'synthetic-A');
    await next.clear();
    await api.restore();
    expect(api.token, isNull);
    api.dispose();
    next.dispose();
  });
  test('photo JPEG normalized and large side bounded', () {
    final raw = img.encodePng(img.Image(width: 1701, height: 90));
    final jpeg = normalizePhoto(Uint8List.fromList(raw));
    expect(jpeg.take(3), [255, 216, 255]);
    expect(img.decodeImage(jpeg)!.width, 1600);
    expect(jpeg.length, lessThan(photoMaxBytes));
  });
  test('stale, future and preview coordinates do not appear recent', () {
    final dt = DateTime.utc(2026, 12, 6, 12);
    expect(
      locationLabel(
        {'sharing': true, 'captured_at': '2026-12-06T11:55:00Z'},
        demo: false,
        me: false,
        now: dt,
      ),
      contains('eski konum'),
    );
    expect(
      locationLabel(
        {'sharing': true, 'captured_at': '2026-12-06T12:05:00Z'},
        demo: false,
        me: false,
        now: dt,
      ),
      contains('tutarsız'),
    );
    expect(
      locationLabel(null, demo: true, me: true, now: dt),
      contains('Canlı değil'),
    );
  });
  test(
    'demo never calls backend, persists edits separately and links task to memory',
    () async {
      SharedPreferences.setMockInitialValues({});
      final api = Api(
        base: 'https://example.invalid',
        client: MockClient((_) async => throw StateError('unexpected network')),
      );
      final model = BizModel(api);
      await model.openDemo(empty: true);
      await model.send('Yürüyüş', true);
      final task = val(model.messages.single, 'id');
      await model.addMemory(
        note: 'Örnek not',
        place: 'Örnek park',
        date: '2026-12-06',
        lat: 40,
        lng: 29,
        demoUrl: 'sample',
        taskId: task,
      );
      final id = val(model.memories.single, 'id');
      expect(model.messages.single['memory_id'], id);
      expect(model.messages.single['completed_at'], isNotNull);
      await model.exit();
      await model.openDemo();
      expect(model.memories.single['id'], id);
      await model.removeMemory(id);
      expect(model.memories, isEmpty);
      expect(model.messages.single['memory_id'], isNull);
      await model.delete('');
      expect(model.demo, isFalse);
      expect(
        (await SharedPreferences.getInstance()).getString(
          'bizbize.flutter.demo.v1',
        ),
        isNull,
      );
      model.dispose();
    },
  );
}
