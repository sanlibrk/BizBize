// ignore_for_file: deprecated_member_use

import 'dart:convert';

import 'package:bizbize_flutter/api.dart';
import 'package:bizbize_flutter/main.dart';
import 'package:bizbize_flutter/model.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:image/image.dart' as img;
import 'package:integration_test/integration_test.dart';

const smtp = String.fromEnvironment('BIZBIZE_TEST_MAILPIT');
const password = 'Synthetic-QA-1289!';

Future<String> codeFor(String email) async {
  for (var retry = 0; retry < 30; retry++) {
    final list = await http.get(Uri.parse('$smtp/api/v1/messages'));
    final messages = (jsonDecode(list.body) as Json)['messages'] as List? ?? [];
    for (final item in messages) {
      final message = item as Json;
      if (!(message['To'] as List? ?? []).any(
        (to) => (to as Json)['Address'] == email,
      )) {
        continue;
      }
      final detail = await http.get(
        Uri.parse('$smtp/api/v1/message/${message['ID']}'),
      );
      final text = (jsonDecode(detail.body) as Json)['Text'] as String? ?? '';
      final code = RegExp(r'kodun: (\d{6})').firstMatch(text)?.group(1);
      if (code != null) return code;
    }
    await Future<void>.delayed(const Duration(seconds: 1));
  }
  throw StateError('Local synthetic verification mail did not arrive.');
}

Future<void> until(WidgetTester tester, Finder target) async {
  for (var i = 0; i < 100; i++) {
    await tester.pump(const Duration(milliseconds: 100));
    if (target.evaluate().isNotEmpty) return;
    await Future<void>.delayed(const Duration(milliseconds: 100));
  }
  expect(target, findsWidgets);
}

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  testWidgets(
    'Android client and current Fastify pair with two synthetic users',
    (tester) async {
      if (!apiUrl.startsWith('http://10.0.2.2:') &&
          !apiUrl.startsWith('http://127.0.0.1:')) {
        throw StateError('Uses only the local QA backend.');
      }
      if (!smtp.startsWith('http://10.0.2.2:') &&
          !smtp.startsWith('http://127.0.0.1:')) {
        throw StateError('Uses only the local QA mailbox.');
      }
      final nonce = DateTime.now().microsecondsSinceEpoch;
      final a = 'android-a-$nonce@bizbize.test',
          b = 'android-b-$nonce@bizbize.test';
      final api = Api();
      await api.clear();
      final model = BizModel(api);
      final partner = Api();
      addTearDown(partner.dispose);
      await tester.pumpWidget(BizBize(model: model));
      await until(tester, find.text('Birlikte başlayalım'));
      await tester.ensureVisible(find.text('Birlikte başlayalım'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Birlikte başlayalım'));
      await tester.pumpAndSettle();
      await tester.enterText(find.widgetWithText(TextField, 'E-posta'), a);
      await tester.enterText(find.widgetWithText(TextField, 'Şifre'), password);
      await tester.testTextInput.receiveAction(TextInputAction.done);
      final terms = find.byType(CheckboxListTile);
      await tester.ensureVisible(terms);
      await tester.pumpAndSettle();
      await tester.tap(terms);
      await tester.pumpAndSettle();
      await tester.ensureVisible(find.text('Hesap oluştur'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Hesap oluştur'));
      await until(tester, find.text('E-postanı doğrula.'));
      final codeA = await codeFor(a);
      await tester.enterText(
        find.widgetWithText(TextField, 'Doğrulama kodu'),
        codeA,
      );
      await tester.testTextInput.receiveAction(TextInputAction.done);
      await tester.ensureVisible(find.text('E-postamı doğrula'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('E-postamı doğrula'));
      await until(tester, find.text('Davet kodu oluştur'));
      final second = await partner.post('/v1/auth/register', {
        'email': b,
        'password': password,
        'terms_version': '2026-11-10',
      }, anonymous: true);
      partner.token = val(second, 'token');
      await partner.post('/v1/auth/verify', {'code': await codeFor(b)});
      final invite = await model.invite();
      await partner.action('joinPair', {'code': invite});
      await model.refresh();
      await until(tester, find.text('Birlikte, her yerde.'));
      await tester.tap(find.text('Mesajlar'));
      await tester.pumpAndSettle();
      await tester.enterText(find.byType(TextField), 'Android sentetik mesajı');
      await tester.tap(find.byTooltip('Gönder'));
      await until(tester, find.text('Android sentetik mesajı'));
      expect(
        rows(await partner.get('/v1/shared'), 'messages').single['body'],
        'Android sentetik mesajı',
      );
      final taskId = BizModel.newId();
      await partner.action('sendMessage', {
        'id': taskId,
        'body': 'Sentetik ortak görev',
        'kind': 'task',
      });
      await model.refresh();
      expect(model.messages.any((m) => m['id'] == taskId), isTrue);
      await model.addMemory(
        note: 'Android QA JPEG',
        place: 'Yerel kontrol',
        date: '2026-12-06',
        lat: 41,
        lng: 29,
        jpeg: img.encodeJpg(img.Image(width: 24, height: 24)),
        taskId: taskId,
      );
      final shared = await partner.get('/v1/shared'),
          memory = rows(shared, 'memories').single;
      expect(rows(shared, 'messages').last['memory_id'], memory['id']);
      expect((await partner.photo(val(memory, 'id'))).take(3), [255, 216, 255]);
      await partner.action('reportContent', {
        'id': BizModel.newId(),
        'kind': 'memory',
        'content_id': memory['id'],
        'reason': 'other',
        'details': 'Synthetic QA report',
      });
      await model.removeMemory(val(memory, 'id'));
      expect(rows(await partner.get('/v1/shared'), 'memories'), isEmpty);
      await model.delete(password);
      expect(rows(await partner.get('/v1/shared'), 'members'), isEmpty);
      await partner.action('deleteAccount', {'password': password});
    },
    timeout: const Timeout(Duration(minutes: 4)),
  );
}
