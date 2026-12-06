// ignore_for_file: deprecated_member_use

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'api.dart';
import 'model.dart';
import 'settings.dart';
import 'ui.dart';

enum _Auth { welcome, signup, login, reset }

class AuthPage extends StatefulWidget {
  const AuthPage(this.model, {super.key});
  final BizModel model;
  @override
  State<AuthPage> createState() => _AuthPageState();
}

class _AuthPageState extends State<AuthPage> with Busy<AuthPage> {
  final email = TextEditingController(), password = TextEditingController();
  _Auth mode = _Auth.welcome;
  bool accepted = false;
  BizModel get app => widget.model;
  void go(_Auth next) => setState(() {
    mode = next;
    note = '';
  });
  Future<void> submit() async {
    final address = email.text.trim();
    if (!RegExp(r'^\S+@\S+\.\S+$').hasMatch(address)) {
      throw const ApiError('Geçerli bir e-posta adresi gir.');
    }
    if (mode == _Auth.reset) {
      await app.forgot(address);
      if (mounted) await open(context, PasswordPage(app, email: address));
      return;
    }
    if (password.text.length < 10) {
      throw const ApiError('Şifren en az 10 karakter olmalı.');
    }
    if (mode == _Auth.signup && !accepted) {
      throw const ApiError('Kullanım koşullarını kabul et.');
    }
    await app.signIn(address, password.text, signup: mode == _Auth.signup);
  }

  @override
  void dispose() {
    email.dispose();
    password.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => BizPage(
    children: [
      Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          logo(),
          Flexible(
            child: Align(
              alignment: Alignment.centerRight,
              child: eyebrow('SADECE İKİNİZE'),
            ),
          ),
        ],
      ),
      if (mode == _Auth.welcome) ...[
        const _Hero(),
        eyebrow('HER GÜN, BİRAZ DAHA YAKIN'),
        heading('Aynı hikâyenin\niki güzel yanı.', 39),
        body(
          'Anılarınız bir haritada, sohbetiniz hep yanınızda. Mesafeler değişse de birbirinize yakın kalın.',
          quiet: true,
        ),
        action(
          'Birlikte başlayalım',
          () => go(_Auth.signup),
          icon: Icons.arrow_forward,
        ),
        action('Zaten hesabım var', () => go(_Auth.login), secondary: true),
        TextButton(
          onPressed: busy ? null : () => run(app.openDemo),
          child: const Text('Örnek dünyayı keşfet ↗'),
        ),
        Center(
          child: body(
            'Hesapsız, açıkça işaretlenmiş yerel önizleme',
            quiet: true,
          ),
        ),
        if (app.notice.isNotEmpty) body(app.notice),
      ] else ...[
        Align(
          alignment: Alignment.centerLeft,
          child: IconButton(
            tooltip: 'Geri',
            onPressed: busy ? null : () => go(_Auth.welcome),
            icon: const Icon(Icons.arrow_back),
          ),
        ),
        eyebrow('İKİNİZE AİT BİR ALAN'),
        heading(switch (mode) {
          _Auth.signup => 'Güzel şeyler\nburada başlasın.',
          _Auth.reset => 'Yeniden merhaba.',
          _ => 'Hoş geldin.',
        }, 35),
        body(switch (mode) {
          _Auth.signup =>
            'Hesabını oluştur, sonra davet kodunla partnerinle eşleş.',
          _Auth.reset => 'Şifreni yenilemek için e-posta adresini gir.',
          _ => 'Ortak dünyanıza kaldığınız yerden devam edin.',
        }, quiet: true),
        AutofillGroup(
          child: stack([
            field(
              'E-posta',
              email,
              hint: 'sen@ornek.com',
              keyboard: TextInputType.emailAddress,
              autofill: [AutofillHints.email],
            ),
            if (mode != _Auth.reset)
              field(
                'Şifre',
                password,
                hint: 'En az 10 karakter',
                secret: true,
                autofill: [
                  mode == _Auth.signup
                      ? AutofillHints.newPassword
                      : AutofillHints.password,
                ],
              ),
          ]),
        ),
        if (!app.api.configured)
          panel(
            body(
              'Canlı hesap bağlantısı henüz kurulmadı. Yerel önizlemeyi deneyebilirsin.',
            ),
          ),
        if (mode == _Auth.signup)
          CheckboxListTile(
            contentPadding: EdgeInsets.zero,
            value: accepted,
            onChanged: busy
                ? null
                : (value) => setState(() => accepted = value ?? false),
            title: body(
              'Kullanım koşullarını kabul ediyorum; gizlilik politikasını okudum.',
            ),
          ),
        action(
          switch (mode) {
            _Auth.signup => 'Hesap oluştur',
            _Auth.reset => 'Yenileme kodu gönder',
            _ => 'Giriş yap',
          },
          busy || !app.api.configured || (mode == _Auth.signup && !accepted)
              ? null
              : () => run(submit),
        ),
        if (mode == _Auth.login)
          TextButton(
            onPressed: busy ? null : () => go(_Auth.reset),
            child: const Text('Şifremi unuttum'),
          ),
        TextButton(
          onPressed: busy
              ? null
              : () => go(mode == _Auth.signup ? _Auth.login : _Auth.signup),
          child: Text(
            mode == _Auth.signup
                ? 'Hesabın var mı? Giriş yap'
                : 'Yeni misin? Hesap oluştur',
          ),
        ),
        if (!app.api.configured)
          action(
            'Yerel önizlemeyi aç',
            busy ? null : () => run(app.openDemo),
            secondary: true,
          ),
      ],
      feedback(),
      TextButton(
        onPressed: () => open(context, const LegalPage()),
        child: const Text('Gizlilik politikası'),
      ),
      TextButton(
        onPressed: () => open(context, const LegalPage(terms: true)),
        child: const Text('Kullanım koşulları ve destek'),
      ),
      Center(
        child: body(
          'İki kişilik alan. Konum paylaşımı senin kontrolünde.',
          quiet: true,
        ),
      ),
    ],
  );
}

class _Hero extends StatelessWidget {
  const _Hero();
  @override
  Widget build(BuildContext context) => ClipRRect(
    borderRadius: BorderRadius.circular(30),
    child: SizedBox(
      height: 245,
      child: Stack(
        fit: StackFit.expand,
        children: [
          CustomPaint(painter: _HeroMap()),
          Positioned(
            left: 24,
            top: 24,
            child: Transform.rotate(
              angle: -.14,
              child: panel(
                Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Image.asset(
                      'assets/icon.png',
                      width: 124,
                      height: 116,
                      fit: BoxFit.cover,
                      excludeFromSemantics: true,
                    ),
                    const SizedBox(height: 7),
                    const Text(
                      'Birlikte biriktirdikleriniz.',
                      style: TextStyle(
                        fontFamily: 'serif',
                        fontStyle: FontStyle.italic,
                        fontSize: 11,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
          const Positioned(
            right: 30,
            bottom: 62,
            child: CircleAvatar(
              radius: 25,
              backgroundColor: white,
              child: Icon(Icons.favorite_border, color: pink),
            ),
          ),
          Positioned(
            right: 18,
            bottom: 12,
            child: panel(body('İkinizin küçük dünyası', quiet: true)),
          ),
        ],
      ),
    ),
  );
}

class _HeroMap extends CustomPainter {
  @override
  void paint(Canvas c, Size s) {
    c.drawColor(const Color(0xffedece2), BlendMode.src);
    c.save();
    c.scale(s.width / 380, s.height / 320);
    Path path(List<double> a) => Path()
      ..moveTo(a[0], a[1])
      ..cubicTo(a[2], a[3], a[4], a[5], a[6], a[7]);
    final river = path([260, -20, 145, 120, 315, 160, 268, 345]);
    c.drawPath(
      river,
      Paint()
        ..color = const Color(0xffcee0dc)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 62,
    );
    for (final road in [
      path([-10, 240, 100, 110, 270, 175, 410, 70]),
      path([80, 340, 130, 190, 265, 220, 410, 215]),
    ]) {
      c.drawPath(
        road,
        Paint()
          ..color = const Color(0xffdfdacf)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 24,
      );
      c.drawPath(
        road,
        Paint()
          ..color = cream
          ..style = PaintingStyle.stroke
          ..strokeWidth = 17,
      );
    }
    c.restore();
  }

  @override
  bool shouldRepaint(_HeroMap oldDelegate) => false;
}

class VerifyPage extends StatefulWidget {
  const VerifyPage(this.app, {super.key});
  final BizModel app;
  @override
  State<VerifyPage> createState() => _VerifyPageState();
}

class _VerifyPageState extends State<VerifyPage> with Busy<VerifyPage> {
  final code = TextEditingController();
  Timer? poll;
  String delivery = '';
  @override
  void initState() {
    super.initState();
    unawaited(_delivery());
    poll = Timer.periodic(
      const Duration(seconds: 5),
      (_) => unawaited(_delivery()),
    );
  }

  Future<void> _delivery() async {
    if (!widget.app.foreground || busy) return;
    try {
      final status = await widget.app.delivery();
      if (mounted) {
        setState(
          () => delivery = switch (status) {
            'queued' => 'E-posta gönderim kuyruğunda.',
            'retrying' =>
              'Posta sağlayıcısına ulaşılamadı. Sunucu yeniden deniyor.',
            'accepted' =>
              'Posta sağlayıcısı iletiyi kabul etti. Gelen kutusu ve Spam klasörünü kontrol et.',
            'expired' => 'Kodun süresi doldu. Yeni kod iste.',
            'verified' => 'E-posta doğrulandı.',
            _ => 'Gönderim durumu alınamadı.',
          },
        );
      }
    } catch (_) {}
  }

  @override
  void dispose() {
    poll?.cancel();
    code.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => BizPage(
    children: [
      logo(),
      heading('E-postanı doğrula.'),
      body(
        '${widget.app.user?['email']} adresine gelen altı haneli kodu gir. Kod 15 dakika geçerli.',
      ),
      if (delivery.isNotEmpty) body(delivery, quiet: true),
      field(
        'Doğrulama kodu',
        code,
        max: 6,
        keyboard: TextInputType.number,
        autofill: [AutofillHints.oneTimeCode],
      ),
      action(
        'E-postamı doğrula',
        busy
            ? null
            : () => run(() async {
                if (!RegExp(r'^\d{6}$').hasMatch(code.text.trim())) {
                  throw const ApiError('Altı haneli kodu gir.');
                }
                await widget.app.verify(code.text.trim());
              }),
      ),
      action(
        'Yeni kod gönder',
        busy
            ? null
            : () => run(() async {
                await widget.app.resend();
                if (mounted) {
                  setState(
                    () => note =
                        'Yeni kod e-posta kuyruğuna alındı. Önceki kod geçersizdir.',
                  );
                }
              }),
        secondary: true,
      ),
      feedback(),
      action(
        'Gizlilik politikası',
        () => open(context, const LegalPage()),
        secondary: true,
      ),
      action(
        'Çıkış yap',
        busy ? null : () => run(widget.app.exit),
        secondary: true,
      ),
      action(
        'Hesabımı sil',
        busy ? null : () => run(() => removeAccount(context, widget.app)),
        secondary: true,
      ),
    ],
  );
}

class PairPage extends StatefulWidget {
  const PairPage(this.app, {super.key});
  final BizModel app;
  @override
  State<PairPage> createState() => _PairPageState();
}

class _PairPageState extends State<PairPage> with Busy<PairPage> {
  final code = TextEditingController();
  String invite = '';
  @override
  void dispose() {
    code.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => BizPage(
    children: [
      logo(),
      eyebrow('SADECE İKİNİZE'),
      heading('Birlikte başlayın.'),
      body('Ortak dünyanız için tanıdığın kişiyle özel davet kodunu paylaş.'),
      action(
        invite.isEmpty ? 'Davet kodu oluştur' : 'Yeni kod oluştur',
        busy
            ? null
            : () => run(() async {
                final next = await widget.app.invite();
                if (mounted) setState(() => invite = next);
              }),
        icon: Icons.link,
      ),
      if (invite.isNotEmpty)
        panel(
          stack([
            SelectableText(
              invite.length == 12
                  ? '${invite.substring(0, 6)} ${invite.substring(6)}'
                  : invite,
              textAlign: TextAlign.center,
              style: const TextStyle(
                color: pink,
                fontSize: 26,
                letterSpacing: 3,
              ),
            ),
            body(
              '24 saat geçerli. Yeni kod oluşturmak eski kodu iptal eder.',
              quiet: true,
            ),
            action(
              'Kodu kopyala',
              () => run(() async {
                await Clipboard.setData(ClipboardData(text: invite));
                if (mounted) {
                  setState(
                    () => note = 'Kod kopyalandı. Yalnızca partnerinle paylaş.',
                  );
                }
              }),
              secondary: true,
              icon: Icons.copy,
            ),
          ]),
        ),
      if (widget.app.coupleId == null) ...[
        const Divider(),
        field(
          'Partnerinin davet kodu',
          code,
          hint: '12 karakterlik kod',
          max: 15,
        ),
        action(
          'Eşleş ve devam et',
          busy
              ? null
              : () => run(() async {
                  if (!RegExp(
                    r'^[0-9a-fA-F]{12}$',
                  ).hasMatch(code.text.replaceAll(RegExp(r'[\s-]'), ''))) {
                    throw const ApiError(
                      '12 karakterlik geçerli davet kodunu gir.',
                    );
                  }
                  await widget.app.join(code.text);
                }),
          secondary: true,
        ),
      ] else ...[
        body(
          'Partnerinin katılmasını bekliyoruz. Katıldığında ortak haritanız açılır.',
          quiet: true,
        ),
        action(
          'Davetimi iptal et',
          busy
              ? null
              : () => run(() async {
                  await widget.app.disconnect();
                  if (mounted) setState(() => invite = '');
                }),
          secondary: true,
        ),
      ],
      body(widget.app.sync, quiet: true),
      feedback(),
      action(
        'Çıkış yap',
        busy ? null : () => run(widget.app.exit),
        secondary: true,
        icon: Icons.logout,
      ),
      action(
        'Hesabımı sil',
        busy ? null : () => run(() => removeAccount(context, widget.app)),
        secondary: true,
      ),
    ],
  );
}

class PasswordPage extends StatefulWidget {
  const PasswordPage(this.app, {super.key, this.email});
  final BizModel app;
  final String? email;
  @override
  State<PasswordPage> createState() => _PasswordPageState();
}

class _PasswordPageState extends State<PasswordPage> with Busy<PasswordPage> {
  final code = TextEditingController(),
      current = TextEditingController(),
      password = TextEditingController();
  @override
  void dispose() {
    code.dispose();
    current.dispose();
    password.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => BizPage(
    title: 'Yeni şifreni belirle',
    busy: busy,
    children: [
      if (widget.email != null) ...[
        body(
          'Bu adrese bağlı hesap varsa yenileme kodu e-posta kuyruğuna alındı. Altı haneli kodu gir.',
        ),
        field(
          'Yenileme kodu',
          code,
          max: 6,
          keyboard: TextInputType.number,
          autofill: [AutofillHints.oneTimeCode],
        ),
      ] else
        field(
          'Mevcut şifren',
          current,
          secret: true,
          autofill: [AutofillHints.password],
        ),
      field(
        'Yeni şifre',
        password,
        secret: true,
        hint: 'En az 10 karakter',
        autofill: [AutofillHints.newPassword],
      ),
      feedback(),
      action(
        'Şifreyi kaydet',
        busy
            ? null
            : () => run(() async {
                if (password.text.length < 10) {
                  throw const ApiError('Şifren en az 10 karakter olmalı.');
                }
                if (widget.email != null &&
                    !RegExp(r'^\d{6}$').hasMatch(code.text.trim())) {
                  throw const ApiError('Altı haneli kodu gir.');
                }
                await widget.app.password(
                  password.text,
                  email: widget.email,
                  code: code.text.trim(),
                  current: current.text,
                );
                if (context.mounted) Navigator.pop(context);
              }),
      ),
    ],
  );
}
