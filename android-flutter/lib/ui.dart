// ignore_for_file: deprecated_member_use

import 'package:flutter/material.dart';

const cream = Color(0xfffbf8f2),
    white = Color(0xfffffefb),
    pink = Color(0xffae596c),
    pale = Color(0xfff3e3e6),
    ink = Color(0xff342e2d),
    muted = Color(0xff716460),
    line = Color(0xffeae2da),
    green = Color(0xff527a72);

Widget heading(String text, [double size = 31]) => Text(
  text,
  style: TextStyle(
    fontFamily: 'serif',
    fontSize: size,
    height: 1.12,
    letterSpacing: -.7,
    color: ink,
  ),
);
Widget body(String text, {bool quiet = false}) => Text(
  text,
  style: TextStyle(color: quiet ? muted : ink, fontSize: 14, height: 1.55),
);
Widget eyebrow(String text) => Text(
  text,
  style: const TextStyle(
    color: Color(0xff894156),
    fontSize: 11,
    letterSpacing: 1.8,
    fontWeight: FontWeight.w700,
  ),
);
Widget logo() => Row(
  mainAxisSize: MainAxisSize.min,
  children: [
    Container(
      width: 40,
      height: 40,
      decoration: BoxDecoration(
        color: pale,
        borderRadius: BorderRadius.circular(14),
      ),
      child: const Icon(Icons.favorite_border, color: pink),
    ),
    const SizedBox(width: 8),
    heading('biz bize.', 27),
  ],
);
Widget action(
  String label,
  VoidCallback? tap, {
  bool secondary = false,
  IconData? icon,
}) => FilledButton(
  onPressed: tap,
  style: FilledButton.styleFrom(
    backgroundColor: secondary ? pale : const Color(0xff98465b),
    foregroundColor: secondary ? const Color(0xff80394d) : Colors.white,
    minimumSize: const Size(0, 52),
    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(17)),
  ),
  child: Row(
    mainAxisSize: MainAxisSize.min,
    mainAxisAlignment: MainAxisAlignment.center,
    children: [
      if (icon != null) ...[Icon(icon, size: 18), const SizedBox(width: 8)],
      Flexible(child: Text(label, textAlign: TextAlign.center)),
    ],
  ),
);
Widget panel(Widget child) => DecoratedBox(
  decoration: BoxDecoration(
    color: white,
    border: Border.all(color: line),
    borderRadius: BorderRadius.circular(20),
  ),
  child: Padding(padding: const EdgeInsets.all(17), child: child),
);
Widget stack(List<Widget> children, {double gap = 15}) => Column(
  crossAxisAlignment: CrossAxisAlignment.stretch,
  spacing: gap,
  children: children,
);

class BizPage extends StatelessWidget {
  const BizPage({
    super.key,
    this.title,
    required this.children,
    this.busy = false,
  });
  final String? title;
  final List<Widget> children;
  final bool busy;
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: title == null
        ? null
        : AppBar(
            automaticallyImplyLeading: false,
            title: heading(title!, 26),
            actions: [
              IconButton(
                tooltip: 'Kapat',
                onPressed: busy ? null : () => Navigator.maybePop(context),
                icon: const Icon(Icons.close),
              ),
            ],
          ),
    body: SafeArea(
      child: ListView(
        keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
        padding: const EdgeInsets.all(24),
        children: [stack(children)],
      ),
    ),
  );
}

Widget field(
  String label,
  TextEditingController controller, {
  String? hint,
  int? max,
  int lines = 1,
  bool secret = false,
  TextInputType? keyboard,
  List<String>? autofill,
}) => TextField(
  controller: controller,
  obscureText: secret,
  maxLength: max,
  maxLines: lines,
  keyboardType: keyboard,
  autofillHints: autofill,
  enableSuggestions: !secret,
  autocorrect: !secret,
  decoration: InputDecoration(
    labelText: label,
    hintText: hint,
    alignLabelWithHint: lines > 1,
  ),
);

Future<T?> open<T>(BuildContext context, Widget page) =>
    Navigator.push<T>(context, MaterialPageRoute<T>(builder: (_) => page));

mixin Busy<T extends StatefulWidget> on State<T> {
  bool busy = false;
  String note = '';
  Future<void> run(Future<void> Function() work) async {
    if (busy || !mounted) return;
    setState(() {
      busy = true;
      note = '';
    });
    try {
      await work();
    } catch (e) {
      if (mounted) setState(() => note = e.toString());
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Widget feedback() => note.isEmpty
      ? const SizedBox.shrink()
      : Semantics(
          liveRegion: true,
          child: Text(note, style: const TextStyle(color: Color(0xff80394d))),
        );
}
