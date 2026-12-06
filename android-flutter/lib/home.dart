// ignore_for_file: deprecated_member_use

import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:url_launcher/url_launcher.dart';
import 'api.dart';
import 'memory_ui.dart';
import 'model.dart';
import 'settings.dart';
import 'ui.dart';

const defaultPoint = LatLng(41.0255, 28.9776);
LatLng? point(Json? row) {
  final lat = row?['latitude'], lng = row?['longitude'];
  if (lat is! num ||
      lng is! num ||
      !lat.isFinite ||
      !lng.isFinite ||
      lat.abs() > 90 ||
      lng.abs() > 180) {
    return null;
  }
  return LatLng(lat.toDouble().clamp(-85.0511, 85.0511), lng.toDouble());
}

String dateLabel(BuildContext context, String raw, {bool time = false}) {
  final parsed = DateTime.tryParse(raw);
  if (parsed == null) return 'Tarih bilinmiyor';
  final local = time ? parsed.toLocal() : parsed;
  final material = MaterialLocalizations.of(context);
  final date = material.formatMediumDate(local);
  return time
      ? '$date · ${material.formatTimeOfDay(TimeOfDay.fromDateTime(local))}'
      : date;
}

String locationLabel(
  Json? location, {
  required bool demo,
  required bool me,
  DateTime? now,
}) {
  if (demo) return 'Canlı değil · örnek konum';
  if (location?['sharing'] != true) {
    return me ? 'Paylaşımını aç ↗' : 'Konum paylaşılmıyor';
  }
  final captured = DateTime.tryParse(val(location!, 'captured_at'));
  if (captured == null) return 'Zaman bilinmiyor · eski konum';
  final age = (now ?? DateTime.now()).difference(captured);
  if (age.inSeconds < -30) return 'Cihaz saati tutarsız · eski konum';
  final ago = age.inSeconds < 60
      ? 'Az önce'
      : age.inMinutes < 60
      ? '${age.inMinutes} dk önce'
      : age.inHours < 24
      ? '${age.inHours} sa önce'
      : '${age.inDays} gün önce';
  return age > const Duration(minutes: 2) ? '$ago · eski konum' : ago;
}

class Home extends StatefulWidget {
  const Home(this.app, {super.key});
  final BizModel app;
  @override
  State<Home> createState() => _HomeState();
}

class _HomeState extends State<Home> {
  int tab = 0, focusSerial = 0;
  LatLng? focus;
  late bool tiles = widget.app.demo;
  Timer? ticker;
  String get _tilesKey =>
      widget.app.demo ? 'bizbize.demo.tiles' : 'bizbize.tiles';
  BizModel get app => widget.app;
  @override
  void initState() {
    super.initState();
    unawaited(loadTiles());
    ticker = Timer.periodic(const Duration(seconds: 15), (_) {
      if (mounted && tab == 0) setState(() {});
    });
  }

  Future<void> loadTiles() async {
    final value = (await SharedPreferences.getInstance()).getBool(_tilesKey);
    if (mounted && value != null) setState(() => tiles = value);
  }

  Future<void> setTiles(bool value) async {
    await (await SharedPreferences.getInstance()).setBool(_tilesKey, value);
    if (mounted) setState(() => tiles = value);
  }

  @override
  void dispose() {
    ticker?.cancel();
    super.dispose();
  }

  Future<void> settings() async {
    await open(context, SettingsPage(app, tiles: tiles, onTiles: setTiles));
  }

  void seek(LatLng? p) {
    if (p != null) {
      setState(() {
        tab = 0;
        focus = p;
        focusSerial++;
      });
    }
  }

  Future<void> memory(Json m) async {
    final p = await open<LatLng>(context, MemoryDetail(app, id: val(m, 'id')));
    if (mounted && p != null) seek(p);
  }

  Future<void> add([String? task]) async {
    final pending = await open<bool>(
      context,
      MemoryPage(app, taskId: task, tiles: tiles),
    );
    if (mounted && pending == true) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'Anın kaydedildi. Fotoğraf incelemeden sonra partnerine görünür.',
          ),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final live = app.locations;
    final me = live.where((x) => x['user_id'] == app.userId).firstOrNull;
    final partner = live.where((x) => x['user_id'] != app.userId).firstOrNull;
    final memories = app.memories;
    final latest = memories.firstOrNull;
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(23, 15, 15, 9),
              child: Row(
                children: [
                  Expanded(
                    child: stack([
                      eyebrow('İKİNİZİN DÜNYASI'),
                      heading(
                        [
                          'Birlikte, her yerde.',
                          'Aramızda kalsın.',
                          'Biriken güzellikler.',
                        ][tab],
                      ),
                    ], gap: 6),
                  ),
                  IconButton(
                    tooltip: 'Ayarlar ve konum paylaşımı',
                    onPressed: settings,
                    icon: const Icon(Icons.settings_outlined),
                  ),
                ],
              ),
            ),
            ColoredBox(
              color: app.demo ? pale : const Color(0xffeaf0e9),
              child: Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: 23,
                  vertical: 8,
                ),
                child: Text(
                  app.demo
                      ? '●  ÖNİZLEME · Örnek kişiler ve konumlar, canlı değil'
                      : '●  ${app.sync}',
                  style: const TextStyle(fontSize: 12, color: ink),
                ),
              ),
            ),
            if (app.notice.isNotEmpty)
              TextButton(
                onPressed: () {
                  app.notice = '';
                  app.signal();
                },
                child: Text('${app.notice} ×'),
              ),
            Expanded(
              child: IndexedStack(
                index: tab,
                children: [
                  // Keep scroll and camera state stable while switching tabs.
                  LayoutBuilder(
                    builder: (context, box) => ListView(
                      padding: const EdgeInsets.all(17),
                      children: [
                        stack([
                          Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Expanded(child: _person(true, me, settings)),
                              const SizedBox(width: 8),
                              Expanded(
                                child: _person(
                                  false,
                                  partner,
                                  () => seek(point(partner)),
                                ),
                              ),
                            ],
                          ),
                          SizedBox(
                            height: (box.maxHeight * .48).clamp(210.0, 460.0),
                            child: Stack(
                              children: [
                                Positioned.fill(
                                  child: MapView(
                                    app,
                                    memories: memories,
                                    locations: live,
                                    tiles: tiles && tab == 0,
                                    onMemory: memory,
                                    focus: focus,
                                    focusSerial: focusSerial,
                                  ),
                                ),
                                Positioned(
                                  top: 8,
                                  right: 8,
                                  child: Material(
                                    color: white,
                                    shape: const CircleBorder(),
                                    child: IconButton(
                                      tooltip: 'Son anıya odaklan',
                                      onPressed: () => seek(
                                        point(latest) ??
                                            point(partner) ??
                                            point(me),
                                      ),
                                      icon: const Icon(Icons.my_location),
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          Row(
                            children: [
                              const Icon(
                                Icons.favorite_border,
                                color: pink,
                                size: 14,
                              ),
                              const SizedBox(width: 5),
                              Expanded(
                                child: body(
                                  '${memories.length} anı · ${app.demo ? 'Örnek konum' : 'Partner konumu'}',
                                  quiet: true,
                                ),
                              ),
                            ],
                          ),
                          if (!tiles)
                            TextButton(
                              onPressed: settings,
                              child: const Text(
                                'Çevrim içi harita zemini kapalı · Ayarlar',
                              ),
                            ),
                          if (latest != null)
                            InkWell(
                              onTap: () => memory(latest),
                              borderRadius: BorderRadius.circular(20),
                              child: panel(
                                Row(
                                  children: [
                                    Photo(app, latest, width: 62, height: 60),
                                    const SizedBox(width: 12),
                                    Expanded(
                                      child: stack([
                                        eyebrow('SON BİRİKTİRDİĞİNİZ'),
                                        heading(val(latest, 'place'), 21),
                                        body(
                                          dateLabel(
                                            context,
                                            val(latest, 'happened_on'),
                                          ),
                                          quiet: true,
                                        ),
                                      ], gap: 3),
                                    ),
                                    const Icon(
                                      Icons.north_east,
                                      color: pink,
                                      size: 20,
                                    ),
                                  ],
                                ),
                              ),
                            )
                          else
                            stack([
                              heading('İlk anınız için yer var.', 22),
                              body(
                                'Bir fotoğraf ekleyin; hikâyeniz haritada başlasın.',
                                quiet: true,
                              ),
                            ], gap: 4),
                          action('Anı ekle', () => add(), icon: Icons.add),
                        ]),
                      ],
                    ),
                  ),
                  Chat(app, onTask: add, onMemory: memory),
                  Gallery(app, onAdd: () => add(), onMemory: memory),
                ],
              ),
            ),
          ],
        ),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: tab,
        onDestinationSelected: (v) => setState(() => tab = v),
        backgroundColor: white,
        indicatorColor: pale,
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.map_outlined),
            label: 'Harita',
          ),
          NavigationDestination(
            icon: Icon(Icons.chat_bubble_outline),
            label: 'Mesajlar',
          ),
          NavigationDestination(
            icon: Icon(Icons.photo_library_outlined),
            label: 'Albüm',
          ),
        ],
      ),
    );
  }

  Widget _person(bool mine, Json? loc, VoidCallback tap) => InkWell(
    onTap: tap,
    borderRadius: BorderRadius.circular(20),
    child: panel(
      Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          CircleAvatar(
            radius: 15,
            backgroundColor: mine ? const Color(0xffe2ebe5) : pale,
            child: Text(
              mine ? 'S' : 'P',
              style: TextStyle(color: mine ? green : pink, fontFamily: 'serif'),
            ),
          ),
          const SizedBox(width: 7),
          Expanded(
            child: stack([
              Text(
                mine ? 'Sen' : 'Partnerin',
                style: const TextStyle(fontWeight: FontWeight.w600),
              ),
              Text(
                locationLabel(loc, demo: app.demo, me: mine),
                style: const TextStyle(fontSize: 11, color: muted),
              ),
            ], gap: 3),
          ),
        ],
      ),
    ),
  );
}

class Photo extends StatelessWidget {
  const Photo(this.app, this.memory, {super.key, this.width, this.height});
  final BizModel app;
  final Json memory;
  final double? width, height;
  @override
  Widget build(BuildContext context) {
    final label = '${val(memory, 'place', 'Anı')} fotoğrafı';
    final url = val(memory, 'photo_url');
    Widget fallback([bool loading = false]) => ColoredBox(
      color: pale,
      child: Center(
        child: loading
            ? const SizedBox(
                width: 18,
                height: 18,
                child: CircularProgressIndicator(strokeWidth: 2),
              )
            : const Icon(Icons.photo_outlined, color: pink),
      ),
    );
    Widget display(Uint8List bytes) => Image.memory(
      bytes,
      fit: BoxFit.cover,
      excludeFromSemantics: true,
      errorBuilder: (_, _, _) => fallback(),
    );
    Widget photo;
    if (app.demo && url.startsWith('data:image/jpeg;base64,')) {
      try {
        photo = display(base64Decode(url.split(',').last));
      } catch (_) {
        photo = fallback();
      }
    } else if (app.demo) {
      final sample = RegExp(r'photo-([^?]+)').firstMatch(url)?.group(1);
      photo = Image.asset(
        'assets/demo-${sample ?? '1501339847302-ac426a4a7cbb'}.jpg',
        fit: BoxFit.cover,
        excludeFromSemantics: true,
        errorBuilder: (_, _, _) => fallback(),
      );
    } else {
      photo = FutureBuilder<Uint8List>(
        future: app.photo(val(memory, 'id')),
        builder: (c, s) => s.hasData
            ? display(s.data!)
            : fallback(s.connectionState != ConnectionState.done),
      );
    }
    return Semantics(
      image: true,
      label: label,
      child: SizedBox(
        width: width,
        height: height,
        child: ClipRRect(borderRadius: BorderRadius.circular(12), child: photo),
      ),
    );
  }
}

class Gallery extends StatelessWidget {
  const Gallery(
    this.app, {
    super.key,
    required this.onAdd,
    required this.onMemory,
  });
  final BizModel app;
  final VoidCallback onAdd;
  final ValueChanged<Json> onMemory;
  @override
  Widget build(BuildContext context) {
    final entries = app.memories;
    return CustomScrollView(
      slivers: [
        SliverPadding(
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 5),
          sliver: SliverToBoxAdapter(
            child: Row(
              children: [
                Expanded(
                  child: body('${entries.length} ortak anı', quiet: true),
                ),
                TextButton.icon(
                  onPressed: onAdd,
                  icon: const Icon(Icons.add),
                  label: const Text('Anı ekle'),
                ),
              ],
            ),
          ),
        ),
        if (entries.isEmpty)
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.all(23),
              child: stack([
                heading('Albümünüz sizi bekliyor', 24),
                body(
                  'Eklediğiniz fotoğraflar burada tarih sırasıyla birikir. Aynı anıları haritada da bulabilirsiniz.',
                  quiet: true,
                ),
                action('İlk anınızı ekleyin', onAdd, icon: Icons.add),
              ]),
            ),
          ),
        SliverPadding(
          padding: const EdgeInsets.symmetric(horizontal: 20),
          sliver: SliverGrid(
            gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
              maxCrossAxisExtent: 256,
              crossAxisSpacing: 12,
              mainAxisSpacing: 12,
              mainAxisExtent: 230,
            ),
            delegate: SliverChildBuilderDelegate((context, i) {
              final m = entries[i];
              return Card(
                clipBehavior: Clip.antiAlias,
                color: white,
                child: InkWell(
                  onTap: () => onMemory(m),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Expanded(child: Photo(app, m)),
                      Padding(
                        padding: const EdgeInsets.all(9),
                        child: stack([
                          Text(
                            val(m, 'place'),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontFamily: 'serif',
                              fontSize: 18,
                            ),
                          ),
                          Text(
                            dateLabel(context, val(m, 'happened_on')),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 11, color: muted),
                          ),
                          if (m['moderation_status'] == 'pending')
                            eyebrow('İNCELEME BEKLİYOR'),
                        ], gap: 3),
                      ),
                    ],
                  ),
                ),
              );
            }, childCount: entries.length),
          ),
        ),
        const SliverToBoxAdapter(
          child: Padding(
            padding: EdgeInsets.all(24),
            child: Center(
              child: Text(
                'Her fotoğraf, hikâyenizden bir satır.',
                style: TextStyle(
                  color: muted,
                  fontFamily: 'serif',
                  fontStyle: FontStyle.italic,
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }
}

class Chat extends StatefulWidget {
  const Chat(
    this.app, {
    super.key,
    required this.onTask,
    required this.onMemory,
  });
  final BizModel app;
  final ValueChanged<String> onTask;
  final ValueChanged<Json> onMemory;
  @override
  State<Chat> createState() => _ChatState();
}

class _ChatState extends State<Chat> with Busy<Chat> {
  final text = TextEditingController();
  bool task = false;
  @override
  void dispose() {
    text.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final app = widget.app,
        messages = widget.app.messages.reversed.toList(),
        memories = widget.app.memories;
    return Column(
      children: [
        Expanded(
          child: messages.isEmpty
              ? ListView(
                  padding: const EdgeInsets.all(23),
                  children: [
                    heading('İlk merhabayı sen söyle', 23),
                    body(
                      'Bir mesaj gönder veya birlikte yapacağınız küçük bir görev paylaş.',
                      quiet: true,
                    ),
                  ],
                )
              : ListView.builder(
                  reverse: true,
                  padding: const EdgeInsets.all(17),
                  itemCount: messages.length,
                  itemBuilder: (context, i) {
                    final m = messages[i],
                        mine = messages[i]['author_id'] == app.userId;
                    final linked = memories
                        .where((x) => x['id'] == m['memory_id'])
                        .firstOrNull;
                    return Padding(
                      padding: const EdgeInsets.symmetric(vertical: 7),
                      child: Align(
                        alignment: mine
                            ? Alignment.centerRight
                            : Alignment.centerLeft,
                        child: FractionallySizedBox(
                          widthFactor: .9,
                          child: Column(
                            crossAxisAlignment: mine
                                ? CrossAxisAlignment.end
                                : CrossAxisAlignment.start,
                            children: [
                              DecoratedBox(
                                decoration: BoxDecoration(
                                  color: mine ? pale : white,
                                  borderRadius: BorderRadius.circular(18),
                                ),
                                child: Padding(
                                  padding: const EdgeInsets.all(12),
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      if (m['kind'] == 'task')
                                        eyebrow(
                                          m['completed_at'] == null
                                              ? 'KÜÇÜK BİR GÖREV'
                                              : 'TAMAMLANDI',
                                        ),
                                      body(val(m, 'body')),
                                      if (m['kind'] == 'task' &&
                                          m['completed_at'] == null) ...[
                                        TextButton(
                                          onPressed: busy
                                              ? null
                                              : () => run(
                                                  () => app.complete(
                                                    val(m, 'id'),
                                                  ),
                                                ),
                                          child: const Text('Tamamladım'),
                                        ),
                                        TextButton(
                                          onPressed: busy
                                              ? null
                                              : () =>
                                                    widget.onTask(val(m, 'id')),
                                          child: const Text(
                                            'Fotoğrafla anıya dönüştür',
                                          ),
                                        ),
                                      ],
                                      if (linked != null)
                                        TextButton(
                                          onPressed: () =>
                                              widget.onMemory(linked),
                                          child: const Text('Ortak anıyı aç'),
                                        ),
                                    ],
                                  ),
                                ),
                              ),
                              if (!mine && !app.demo)
                                TextButton(
                                  onPressed: () => open(
                                    context,
                                    ReportPage(
                                      app,
                                      kind: 'message',
                                      contentId: val(m, 'id'),
                                    ),
                                  ),
                                  child: const Text('Mesajı bildir'),
                                ),
                              Text(
                                dateLabel(
                                  context,
                                  val(m, 'created_at'),
                                  time: true,
                                ),
                                style: const TextStyle(
                                  color: muted,
                                  fontSize: 10,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    );
                  },
                ),
        ),
        feedback(),
        if (task)
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14),
            child: body(
              'Bir görev gönderiyorsun · tamamlanıp anıya dönüşebilir',
              quiet: true,
            ),
          ),
        Padding(
          padding: const EdgeInsets.fromLTRB(10, 5, 10, 8),
          child: Row(
            children: [
              IconButton(
                tooltip: task ? 'Mesaja geç' : 'Görev gönder',
                onPressed: busy ? null : () => setState(() => task = !task),
                icon: Icon(
                  task ? Icons.chat_bubble_outline : Icons.checklist,
                  color: pink,
                ),
              ),
              Expanded(
                child: TextField(
                  controller: text,
                  maxLength: 2000,
                  maxLines: 3,
                  minLines: 1,
                  decoration: InputDecoration(
                    labelText: task ? 'Görev metni' : 'Mesaj',
                    counterText: '',
                    hintText: task
                        ? 'Birlikte yapılacak küçük bir şey…'
                        : 'İçinden geçen bir şey…',
                  ),
                ),
              ),
              ListenableBuilder(
                listenable: text,
                builder: (_, _) => IconButton.filled(
                  tooltip: 'Gönder',
                  onPressed: busy || text.text.trim().isEmpty
                      ? null
                      : () => run(() async {
                          await app.send(text.text, task);
                          if (mounted) {
                            text.clear();
                            setState(() => task = false);
                          }
                        }),
                  icon: const Icon(Icons.send_outlined),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class MapView extends StatefulWidget {
  const MapView(
    this.app, {
    super.key,
    required this.tiles,
    this.memories = const [],
    this.locations = const [],
    this.onMemory,
    this.onPick,
    this.selected,
    this.focus,
    this.focusSerial = 0,
  });
  final BizModel app;
  final bool tiles;
  final Rows memories, locations;
  final ValueChanged<Json>? onMemory;
  final ValueChanged<LatLng>? onPick;
  final LatLng? selected, focus;
  final int focusSerial;
  @override
  State<MapView> createState() => _MapViewState();
}

class _MapViewState extends State<MapView> {
  final controller = MapController();
  bool ready = false;
  double zoom = 12.5;
  LatLng get initial =>
      widget.focus ??
      point(widget.memories.firstOrNull) ??
      point(widget.locations.firstOrNull) ??
      defaultPoint;
  @override
  void didUpdateWidget(MapView oldWidget) {
    super.didUpdateWidget(oldWidget);
    final target = widget.focus;
    if (ready &&
        target != null &&
        widget.focusSerial != oldWidget.focusSerial) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) controller.move(target, 15);
      });
    } else if (ready &&
        oldWidget.memories.isEmpty &&
        oldWidget.locations.isEmpty &&
        (widget.memories.isNotEmpty || widget.locations.isNotEmpty)) {
      final target = initial;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) controller.move(target, 12.5);
      });
    }
  }

  @override
  void dispose() {
    controller.dispose();
    super.dispose();
  }

  List<Rows> cluster() {
    if (zoom >= 14) return widget.memories.map((m) => [m]).toList();
    final cell = zoom < 9
        ? 0.7
        : zoom < 12
        ? 0.08
        : 0.012;
    final grouped = <String, Rows>{};
    for (final m in widget.memories) {
      final p = point(m);
      if (p == null) continue;
      (grouped['${(p.latitude / cell).floor()}:${(p.longitude / cell).floor()}'] ??=
              [])
          .add(m);
    }
    return grouped.values.toList();
  }

  @override
  Widget build(BuildContext context) => ClipRRect(
    borderRadius: BorderRadius.circular(20),
    child: FlutterMap(
      mapController: controller,
      options: MapOptions(
        initialCenter: initial,
        initialZoom: zoom,
        minZoom: 2,
        maxZoom: 19,
        backgroundColor: const Color(0xffecece1),
        onMapReady: () => ready = true,
        onPositionChanged: (camera, gesture) {
          if ((camera.zoom - zoom).abs() > .25) {
            setState(() => zoom = camera.zoom);
          }
        },
        onTap: (_, p) => widget.onPick?.call(p),
      ),
      children: [
        if (widget.tiles)
          TileLayer(
            urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
            userAgentPackageName: 'com.sanlibrk.bizbize',
            maxNativeZoom: 19,
          ),
        MarkerLayer(
          markers: [
            for (final group in cluster())
              if (point(group.first) case final LatLng p)
                Marker(
                  point: p,
                  width: 44,
                  height: 44,
                  child: Semantics(
                    button: true,
                    label: group.length == 1
                        ? val(group.first, 'place', 'Anı')
                        : '${group.length} anı; yakınlaştır',
                    child: GestureDetector(
                      onTap: group.length == 1
                          ? () => widget.onMemory?.call(group.first)
                          : () => controller.move(p, zoom + 2),
                      child: group.length == 1 && zoom >= 14
                          ? Photo(widget.app, group.first)
                          : CircleAvatar(
                              backgroundColor: pink,
                              foregroundColor: Colors.white,
                              child: group.length == 1
                                  ? const Icon(Icons.favorite, size: 18)
                                  : Text('${group.length}'),
                            ),
                    ),
                  ),
                ),
            for (final loc in widget.locations)
              if (loc['sharing'] == true)
                if (point(loc) case final LatLng p)
                  Marker(
                    point: p,
                    width: 30,
                    height: 30,
                    child: Semantics(
                      label: widget.app.demo
                          ? 'Örnek konum'
                          : loc['user_id'] == widget.app.userId
                          ? 'Senin son konumun'
                          : 'Partnerinin son konumu',
                      child: CircleAvatar(
                        backgroundColor: green,
                        foregroundColor: Colors.white,
                        child: Text(
                          loc['user_id'] == widget.app.userId ? 'S' : 'P',
                        ),
                      ),
                    ),
                  ),
            if (widget.selected case final LatLng p)
              Marker(
                point: p,
                width: 42,
                height: 42,
                child: const Icon(
                  Icons.location_pin,
                  color: pink,
                  size: 40,
                  semanticLabel: 'Seçilen yer',
                ),
              ),
          ],
        ),
        if (widget.tiles)
          RichAttributionWidget(
            attributions: [
              TextSourceAttribution(
                'OpenStreetMap',
                onTap: () =>
                    launchUrl(Uri.https('www.openstreetmap.org', '/copyright')),
              ),
            ],
          ),
      ],
    ),
  );
}
