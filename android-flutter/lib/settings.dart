// ignore_for_file: deprecated_member_use

import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import 'api.dart';
import 'auth_ui.dart';
import 'model.dart';
import 'policies.dart';
import 'ui.dart';

Future<bool> confirm(
  BuildContext context,
  String title,
  String text,
  String label,
) async =>
    (await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: Text(title),
        content: Text(text),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(c, false),
            child: const Text('Vazgeç'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(c, true),
            child: Text(label),
          ),
        ],
      ),
    )) ??
    false;

Future<void> removeAccount(BuildContext context, BizModel app) async {
  if (app.demo) {
    if (await confirm(
      context,
      'Önizleme verisi silinsin mi?',
      'Önizlemede oluşturduğun içerikler cihazdan silinir.',
      'Önizlemeyi sil',
    )) {
      await app.delete('');
    }
    return;
  }
  final password = await showDialog<String>(
    context: context,
    builder: (_) => const _DeleteDialog(),
  );
  if (password != null && password.isNotEmpty) await app.delete(password);
}

class _DeleteDialog extends StatefulWidget {
  const _DeleteDialog();
  @override
  State<_DeleteDialog> createState() => _DeleteDialogState();
}

class _DeleteDialogState extends State<_DeleteDialog> {
  final pw = TextEditingController();
  @override
  void dispose() {
    pw.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: const Text('Hesabın silinsin mi?'),
    content: SingleChildScrollView(
      child: stack([
        body(
          'Hesabın, ortak fotoğraf, mesaj ve konum verileriniz kalıcı olarak silinir. Partnerin de ortak alanı kaybeder. Bu işlem geri alınamaz.',
        ),
        field(
          'Mevcut şifren',
          pw,
          secret: true,
          autofill: [AutofillHints.password],
        ),
      ]),
    ),
    actions: [
      TextButton(
        onPressed: () => Navigator.pop(context),
        child: const Text('Vazgeç'),
      ),
      ListenableBuilder(
        listenable: pw,
        builder: (_, _) => FilledButton(
          onPressed: pw.text.isEmpty
              ? null
              : () => Navigator.pop(context, pw.text),
          child: const Text('Hesabımı sil'),
        ),
      ),
    ],
  );
}

Future<void> contact() async {
  if (!await launchUrl(
    Uri(
      scheme: 'mailto',
      path: supportEmail,
      query: 'subject=Biz%20Bize%20Destek',
    ),
  )) {
    throw const ApiError(
      'E-posta uygulaması açılamadı. Destek adresine doğrudan yazabilirsin.',
    );
  }
}

class LegalPage extends StatefulWidget {
  const LegalPage({super.key, this.terms = false});
  final bool terms;
  @override
  State<LegalPage> createState() => _LegalPageState();
}

class _LegalPageState extends State<LegalPage> with Busy<LegalPage> {
  @override
  Widget build(BuildContext context) => BizPage(
    title: widget.terms ? 'Kullanım koşulları' : 'Gizlilik politikası',
    children: [
      body(
        'Biz Bize · ${widget.terms ? policyVersion : privacyVersion}',
        quiet: true,
      ),
      for (final item in widget.terms ? termsSections : privacySections)
        panel(stack([heading(item[0], 22), body(item[1])])),
      if (!widget.terms)
        panel(
          stack([
            heading('Android haritası', 22),
            body(
              'Harita zemini etkinse OpenStreetMap’e IP adresi ve görüntülenen alanın karo istekleri gönderilir. Harita işaretçileri, fotoğraflar ve hesap anahtarı bu servise gönderilmez. Harita zeminini ayarlarda kapatabilirsin.',
            ),
          ]),
        ),
      SelectableText(supportEmail),
      action(
        'Destek e-postası oluştur',
        busy ? null : () => run(contact),
        secondary: true,
      ),
      feedback(),
    ],
  );
}

class SettingsPage extends StatefulWidget {
  const SettingsPage(
    this.app, {
    super.key,
    required this.tiles,
    required this.onTiles,
  });
  final BizModel app;
  final bool tiles;
  final Future<void> Function(bool) onTiles;
  @override
  State<SettingsPage> createState() => _SettingsPageState();
}

class _SettingsPageState extends State<SettingsPage> with Busy<SettingsPage> {
  late bool tiles = widget.tiles;
  BizModel get app => widget.app;
  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: app,
    builder: (context, _) => BizPage(
      title: 'Sana ait kontroller',
      busy: busy,
      children: [
        panel(
          stack([
            heading('Konum paylaşımı', 23),
            body(
              app.demo
                  ? 'Örnek koordinatlar canlı değildir; cihaz konumu alınmaz.'
                  : 'Konum yalnızca eşleştiğin kişiye gönderilir. Varsayılan olarak kapalıdır. Uygulama arka plandayken paylaşmak ayrı bir seçimdir.',
            ),
            if (!app.demo)
              eyebrow(
                app.backgroundSharing
                    ? 'ARKA PLANDA AÇIK'
                    : app.sharing
                    ? 'PAYLAŞIM AÇIK'
                    : 'PAYLAŞIM KAPALI',
              ),
            action(
              'Uygulama açıkken paylaş',
              busy || app.demo ? null : () => run(() => start(false)),
              icon: Icons.place_outlined,
            ),
            action(
              'Arka planda da paylaş',
              busy || app.demo
                  ? null
                  : () => run(() async {
                      if (await confirm(
                        context,
                        'Arka planda konum paylaşımı',
                        'Bu seçeneği açarsan uygulama görünmüyorken de son konumun eşleştiğin kişiye gönderilir. Android bildirimi paylaşım sürerken görünür. İstediğin an bu ekrandan durdurabilirsin.',
                        'Paylaşımı başlat',
                      )) {
                        await start(true);
                      }
                    }),
              secondary: true,
              icon: Icons.sensors,
            ),
            action(
              'Konum paylaşımını durdur',
              busy || app.demo
                  ? null
                  : () => run(() async {
                      await app.stopSharing();
                      if (mounted) {
                        setState(() => note = 'Konum paylaşımın durduruldu.');
                      }
                    }),
              secondary: true,
            ),
          ]),
        ),
        panel(
          stack([
            heading('Gizlilik ve destek', 23),
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('Çevrim içi harita zemini'),
              subtitle: const Text(
                'OpenStreetMap IP ve görüntülenen alanı alır. Yer işaretleri yerel olarak çizilir.',
              ),
              value: tiles,
              onChanged: busy
                  ? null
                  : (v) => run(() async {
                      await widget.onTiles(v);
                      if (mounted) setState(() => tiles = v);
                    }),
            ),
            action(
              'Gizlilik politikası',
              () => open(context, const LegalPage()),
              secondary: true,
            ),
            action(
              'Kullanım koşulları',
              () => open(context, const LegalPage(terms: true)),
              secondary: true,
            ),
            action(
              'İçerik bildir / partneri engelle',
              () => open(context, ReportPage(app)),
              secondary: true,
            ),
          ]),
        ),
        body(
          app.demo ? 'Hesap kullanılmıyor' : '${app.user?['email']}',
          quiet: true,
        ),
        action(
          app.demo ? 'Önizlemeden çık' : 'Çıkış yap',
          busy ? null : () => run(app.exit),
          secondary: true,
          icon: Icons.logout,
        ),
        if (app.demo)
          action(
            'Boş başlangıcı dene',
            busy
                ? null
                : () => run(() async {
                    if (await confirm(
                      context,
                      'Boş başlangıç',
                      'Önizleme içerikleri kaldırılır.',
                      'Boş başlat',
                    )) {
                      await app.openDemo(empty: true);
                      if (context.mounted) Navigator.pop(context);
                    }
                  }),
            secondary: true,
          ),
        if (!app.demo)
          action(
            'Şifremi değiştir',
            busy ? null : () => open(context, PasswordPage(app)),
            secondary: true,
          ),
        action(
          'Eşleşmeyi bitir',
          busy
              ? null
              : () => run(() async {
                  if (await confirm(
                    context,
                    'Eşleşme bitsin mi?',
                    'Ortak anı ve mesajlar silinir, konum kapanır. Bu işlem geri alınamaz.',
                    'Eşleşmeyi bitir',
                  )) {
                    await app.disconnect();
                    if (app.demo && context.mounted) Navigator.pop(context);
                  }
                }),
          secondary: true,
          icon: Icons.link_off,
        ),
        action(
          app.demo ? 'Yerel önizleme verisini sil' : 'Hesabımı sil',
          busy ? null : () => run(() => removeAccount(context, app)),
          secondary: true,
          icon: Icons.delete_outline,
        ),
        feedback(),
      ],
    ),
  );
  Future<void> start(bool background) async {
    final result = await app.startSharing(background);
    if (mounted) setState(() => note = result);
  }
}

class ReportPage extends StatefulWidget {
  const ReportPage(
    this.app, {
    super.key,
    this.kind = 'partner',
    this.contentId,
  });
  final BizModel app;
  final String kind;
  final String? contentId;
  @override
  State<ReportPage> createState() => _ReportPageState();
}

class _ReportPageState extends State<ReportPage> with Busy<ReportPage> {
  final details = TextEditingController();
  final id = BizModel.newId();
  String reason = 'harassment';
  bool sent = false;
  static const reasons = {
    'harassment': 'Taciz veya tehdit',
    'inappropriate': 'Uygunsuz içerik',
    'privacy': 'Gizlilik veya rıza ihlali',
    'other': 'Diğer',
  };
  @override
  void dispose() {
    details.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => BizPage(
    title: 'Güvenlik ve destek',
    busy: busy,
    children: [
      heading(switch (widget.kind) {
        'message' => 'Mesajı bildir',
        'memory' => 'Anıyı bildir',
        _ => 'Partneri bildir',
      }, 25),
      body(
        'Bildirim özel inceleme kuyruğuna alınır. Açıklamaya şifre veya gereksiz kişisel veri ekleme.',
      ),
      if (widget.app.demo)
        body('Önizlemede bildirim gönderilmez.', quiet: true),
      DropdownButtonFormField<String>(
        initialValue: reason,
        isExpanded: true,
        decoration: const InputDecoration(labelText: 'Bildirim nedeni'),
        items: reasons.entries
            .map(
              (e) =>
                  DropdownMenuItem<String>(value: e.key, child: Text(e.value)),
            )
            .toList(),
        onChanged: busy || sent
            ? null
            : (v) => setState(() => reason = v ?? reason),
      ),
      field('Ek açıklama (isteğe bağlı)', details, lines: 4, max: 1000),
      action(
        sent ? 'Bildirim alındı' : 'Bildirimi gönder',
        busy || sent || widget.app.demo || widget.app.members.length != 2
            ? null
            : () => run(() async {
                await widget.app.api.action('reportContent', {
                  'id': id,
                  'kind': widget.kind,
                  'content_id': widget.contentId,
                  'reason': reason,
                  'details': details.text.trim(),
                });
                if (mounted) {
                  setState(() {
                    sent = true;
                    note = 'Bildirim özel inceleme kuyruğuna kaydedildi.';
                  });
                }
              }),
      ),
      action(
        'Partneri engelle',
        busy || widget.app.demo || widget.app.members.length != 2
            ? null
            : () => run(() async {
                if (await confirm(
                  context,
                  'Partneri engelle',
                  'Ortak erişim kapanır; bu hesapla yeniden eşleşme engellenir.',
                  'Engelle ve kapat',
                )) {
                  await widget.app.disconnect(block: true);
                }
              }),
        secondary: true,
      ),
      feedback(),
      SelectableText(supportEmail),
      action(
        'Destek e-postası oluştur',
        busy ? null : () => run(contact),
        secondary: true,
      ),
    ],
  );
}
