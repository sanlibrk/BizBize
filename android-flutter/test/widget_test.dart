// ignore_for_file: deprecated_member_use

import 'package:bizbize_flutter/main.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  testWidgets('önizleme: sohbet, görev, fotoğraflı anı ve albüm', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(480, 1040);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    SharedPreferences.setMockInitialValues({'bizbize.demo.tiles': false});
    await tester.pumpWidget(const BizBize());
    await tester.pumpAndSettle();
    final preview = find.text('Örnek dünyayı keşfet ↗');
    await tester.ensureVisible(preview);
    await tester.pumpAndSettle();
    await tester.tap(preview);
    await tester.pumpAndSettle();
    expect(find.text('Birlikte, her yerde.'), findsOneWidget);
    await tester.tap(find.text('Mesajlar'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), 'Sentetik bir selam');
    await tester.tap(find.byTooltip('Gönder'));
    await tester.pumpAndSettle();
    expect(find.text('Sentetik bir selam'), findsOneWidget);
    await tester.tap(find.byTooltip('Görev gönder'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), 'Yarın birlikte yürü');
    await tester.tap(find.byTooltip('Gönder'));
    await tester.pumpAndSettle();
    expect(find.text('Yarın birlikte yürü'), findsOneWidget);
    final convert = find.text('Fotoğrafla anıya dönüştür').last;
    await tester.ensureVisible(convert);
    await tester.pumpAndSettle();
    await tester.tap(convert);
    await tester.pumpAndSettle();
    expect(find.text('Görevden bir anıya'), findsOneWidget);
    await tester.tap(find.text('Örnek fotoğrafı kullan'));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.widgetWithText(TextField, 'Bu anı nasıl hatırlayalım?'),
      'Yürüyüş notu',
    );
    await tester.enterText(
      find.widgetWithText(TextField, 'Yer adı'),
      'Sentetik park',
    );
    final select = find.text('Örnek konumu seç');
    await tester.ensureVisible(select);
    await tester.pumpAndSettle();
    await tester.tap(select);
    await tester.pumpAndSettle();
    final save = find.text('Anıyı kaydet ve görevi tamamla');
    await tester.ensureVisible(save);
    await tester.pumpAndSettle();
    await tester.tap(save);
    await tester.pumpAndSettle();
    await tester.tap(find.text('Albüm'));
    await tester.pumpAndSettle();
    expect(find.text('Sentetik park'), findsOneWidget);
    await tester.tap(find.text('Sentetik park'));
    await tester.pumpAndSettle();
    expect(find.text('Yürüyüş notu'), findsOneWidget);
    await tester.ensureVisible(find.text('Bu anıyı sil'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Bu anıyı sil'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Evet, anıyı sil'));
    await tester.pumpAndSettle();
    expect(find.text('Sentetik park'), findsNothing);
  });
}
