// ignore_for_file: deprecated_member_use

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';

import 'api.dart';
import 'auth_ui.dart';
import 'home.dart';
import 'model.dart';
import 'ui.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const BizBize());
}

class BizBize extends StatefulWidget {
  const BizBize({super.key, this.model});
  final BizModel? model;
  @override
  State<BizBize> createState() => _BizBizeState();
}

class _BizBizeState extends State<BizBize> with WidgetsBindingObserver {
  late final BizModel model = widget.model ?? BizModel(Api());
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    unawaited(model.initialize());
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    // Permission UI can transiently mark the process inactive without backgrounding it.
    if (state == AppLifecycleState.resumed ||
        state == AppLifecycleState.paused ||
        state == AppLifecycleState.hidden ||
        state == AppLifecycleState.detached) {
      unawaited(
        model.setForeground(state == AppLifecycleState.resumed).catchError((
          Object e,
        ) {
          model.notice = e.toString();
          model.signal();
        }),
      );
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    model.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: model,
    builder: (context, _) {
      final scope = model.demo
          ? 'demo'
          : '${model.userId}/${model.members.length == 2 ? model.coupleId : ''}';
      final screen = !model.ready
          ? const Scaffold(body: Center(child: CircularProgressIndicator()))
          : model.demo || model.members.length == 2
          ? Home(model)
          : model.user == null
          ? AuthPage(model)
          : !model.verified
          ? VerifyPage(model)
          : PairPage(model);
      return MaterialApp(
        key: ValueKey(scope),
        title: 'Biz Bize',
        debugShowCheckedModeBanner: false,
        locale: const Locale('tr'),
        supportedLocales: const [Locale('tr'), Locale('en')],
        localizationsDelegates: GlobalMaterialLocalizations.delegates,
        theme: ThemeData(
          colorScheme: ColorScheme.fromSeed(
            seedColor: pink,
            surface: white,
            primary: const Color(0xff98465b),
          ),
          scaffoldBackgroundColor: cream,
          appBarTheme: const AppBarTheme(backgroundColor: cream),
          inputDecorationTheme: InputDecorationTheme(
            filled: true,
            fillColor: white,
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(14),
              borderSide: const BorderSide(color: line),
            ),
          ),
        ),
        home: screen,
      );
    },
  );
}
