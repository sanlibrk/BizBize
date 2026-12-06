import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;

typedef Json = Map<String, dynamic>;
typedef Rows = List<Json>;
Rows rows(Json json, String key) => (json[key] as List? ?? [])
    .map((entry) => Map<String, dynamic>.from(entry as Map))
    .toList();
String val(Json row, String key, [String fallback = '']) =>
    (row[key] as String?) ?? fallback;
const appVersion = '0.2.0';
const apiUrl = String.fromEnvironment('BIZBIZE_API_URL');
const serverless = bool.fromEnvironment(
  'BIZBIZE_SERVERLESS',
  defaultValue: true,
);
const photoMaxBytes = (serverless ? 3 : 5) * 1024 * 1024;

class ApiError implements Exception {
  const ApiError(this.message, [this.status]);
  final String message;
  final int? status;
  @override
  String toString() => message;
}

class Api {
  Api({String base = apiUrl, http.Client? client, FlutterSecureStorage? vault})
    : base = base.trim().replaceFirst(RegExp(r'/+$'), ''),
      _client = client ?? http.Client(),
      _vault = vault ?? const FlutterSecureStorage();
  final String base;
  final http.Client _client;
  final FlutterSecureStorage _vault;
  static const key = 'bizbize.flutter.session.v1';
  Future<void> Function()? onExpired;
  String? token;
  bool get configured => base.isNotEmpty;

  Future<void> restore() async => token = await _vault.read(key: key);
  Future<void> accept(String? value) async {
    if (value == null || value.isEmpty) {
      throw const ApiError('Sunucu oturum anahtarı döndürmedi.');
    }
    await _vault.write(key: key, value: value);
    token = value;
  }

  Future<void> clear() async {
    token = null;
    await _vault.delete(key: key);
  }

  Future<Json> get(String path) => request(path);
  Future<Json> post(String path, Json data, {bool anonymous = false}) =>
      request(path, data, anonymous);
  Future<Json> action(String name, [Json data = const {}]) =>
      post('/v1/actions/$name', data);

  Future<Uint8List> photo(String id) async => base64Decode(
    val(await get('/v1/photos/${Uri.encodeComponent(id)}'), 'base64'),
  );

  Future<Json> request(
    String path, [
    Json? data,
    bool anonymous = false,
  ]) async {
    if (!configured) {
      throw const ApiError(
        'Sunucu adresi yapılandırılmadı. Yerel önizlemeyi açabilirsin.',
      );
    }
    final uri = Uri.parse('$base$path');
    final debugHost = {'localhost', '127.0.0.1', '10.0.2.2'}.contains(uri.host);
    if (uri.userInfo.isNotEmpty ||
        uri.host.isEmpty ||
        (uri.scheme != 'https' &&
            !(kDebugMode && debugHost && uri.scheme == 'http'))) {
      throw const ApiError('Geçerli bir HTTPS sunucu adresi gerekli.');
    }
    final requestToken = token;
    final request = http.Request(data == null ? 'GET' : 'POST', uri)
      ..followRedirects = false
      ..headers.addAll({
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-BizBize-Client': 'native',
        if (!anonymous && requestToken != null)
          'Authorization': 'Bearer $requestToken',
      });
    if (data != null) request.body = jsonEncode(data);
    late http.Response response;
    try {
      response = await _client
          .send(request)
          .then(http.Response.fromStream)
          .timeout(const Duration(seconds: 20));
    } catch (_) {
      throw const ApiError(
        'Sunucuya ulaşılamadı. İnternetini ve sunucu bağlantısını kontrol et.',
      );
    }
    if (response.statusCode == 401 &&
        !anonymous &&
        requestToken != null &&
        token == requestToken) {
      await onExpired?.call();
    }
    Json? decoded;
    try {
      decoded = Map<String, dynamic>.from(
        jsonDecode(utf8.decode(response.bodyBytes)) as Map,
      );
    } catch (_) {
      // A reverse proxy may return HTML or an empty error response.
    }
    if (response.statusCode < 200 ||
        response.statusCode >= 300 ||
        decoded == null) {
      final error = decoded?['error'];
      throw ApiError(
        error is Map && error['message'] is String
            ? error['message'] as String
            : 'Sunucu işlemi tamamlanamadı.',
        response.statusCode,
      );
    }
    return decoded;
  }

  void dispose() => _client.close();
}
