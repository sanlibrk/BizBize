// ignore_for_file: invalid_use_of_visible_for_testing_member

// This is a host-only transport check. The device widget flow is in live_api_test.dart.
import 'dart:convert';
import 'dart:io';
import 'package:bizbize_flutter/api.dart';
import 'package:bizbize_flutter/model.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/io_client.dart';
import 'package:image/image.dart' as img;
import 'package:shared_preferences/shared_preferences.dart';

class _LocalHttp extends HttpOverrides {}

const backend = 'http://127.0.0.1:3101';
const smtp = 'http://127.0.0.1:18025';
const secret = 'Synthetic-QA-1289!';
Future<String> codeFor(
  IOClient client,
  String address, {
  bool reset = false,
}) async {
  for (var retry = 0; retry < 30; retry++) {
    final list = await client.get(Uri.parse('$smtp/api/v1/messages'));
    final messages = (jsonDecode(list.body) as Json)['messages'] as List? ?? [];
    for (final item in messages) {
      final row = item as Json;
      if (reset &&
          !(row['Subject'] as String? ?? '').contains('Şifre yenileme')) {
        continue;
      }
      if (!(row['To'] as List? ?? []).any(
        (to) => (to as Json)['Address'] == address,
      )) {
        continue;
      }
      final detail = await client.get(
        Uri.parse('$smtp/api/v1/message/${row['ID']}'),
      );
      final text = (jsonDecode(detail.body) as Json)['Text'] as String? ?? '';
      final code = RegExp(r'kodun: (\d{6})').firstMatch(text)?.group(1);
      if (code != null) {
        return code;
      }
    }
    await Future<void>.delayed(const Duration(seconds: 1));
  }
  throw StateError('Synthetic verification mail did not arrive.');
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('Flutter model -> actual isolated Fastify/SMTP/PostgreSQL', () async {
    FlutterSecureStorage.setMockInitialValues({});
    SharedPreferences.setMockInitialValues({});
    IOClient transport() => HttpOverrides.runWithHttpOverrides(
      () => IOClient(HttpClient()),
      _LocalHttp(),
    );
    final mail = transport(),
        a = BizModel(Api(base: backend, client: transport())),
        b = Api(base: backend, client: transport());
    addTearDown(() {
      mail.close();
      a.dispose();
      b.dispose();
    });
    final nonce = DateTime.now().microsecondsSinceEpoch;
    final first = 'flutter-first-$nonce@bizbize.test',
        second = 'flutter-second-$nonce@bizbize.test';
    await a.initialize();
    await a.signIn(first, secret, signup: true);
    await a.verify(await codeFor(mail, first));
    expect(a.verified, isTrue);
    final partner = await b.post('/v1/auth/register', {
      'email': second,
      'password': secret,
      'terms_version': '2026-11-10',
    }, anonymous: true);
    b.token = val(partner, 'token');
    await b.post('/v1/auth/verify', {'code': await codeFor(mail, second)});
    final invite = await a.invite();
    await b.action('joinPair', {'code': invite});
    await a.refresh();
    expect(a.members.length, 2);
    await a.send('Sentetik Flutter mesajı', false);
    await a.send('Sentetik Flutter görevi', true);
    final task = rows(
      await b.get('/v1/shared'),
      'messages',
    ).singleWhere((m) => m['kind'] == 'task');
    await a.addMemory(
      note: 'Sentetik Android notu',
      place: 'Test parkı',
      date: '2026-12-06',
      lat: 41,
      lng: 29,
      jpeg: img.encodeJpg(img.Image(width: 24, height: 24)),
      taskId: val(task, 'id'),
    );
    final shared = await b.get('/v1/shared'),
        m = rows(shared, 'memories').single;
    expect(
      rows(
        shared,
        'messages',
      ).singleWhere((m) => m['kind'] == 'task')['memory_id'],
      m['id'],
    );
    expect((await b.photo(val(m, 'id'))).take(3), [255, 216, 255]);
    await b.action('reportContent', {
      'id': BizModel.newId(),
      'kind': 'memory',
      'content_id': m['id'],
      'reason': 'other',
      'details': 'Synthetic QA report',
    });
    await a.removeMemory(val(m, 'id'));
    expect(rows(await b.get('/v1/shared'), 'memories'), isEmpty);
    const replacement = 'Synthetic-QA-reset-294!';
    await a.exit();
    expect(a.session, isNull);
    await a.forgot(first);
    await a.password(
      replacement,
      email: first,
      code: await codeFor(mail, first, reset: true),
    );
    await a.signIn(first, replacement, signup: false);
    expect(a.members.length, 2);
    await a.delete(replacement);
    expect(rows(await b.get('/v1/shared'), 'members'), isEmpty);
    await b.action('deleteAccount', {'password': secret});
  }, timeout: const Timeout(Duration(minutes: 2)));
}
