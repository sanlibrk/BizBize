// ignore_for_file: deprecated_member_use

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:image/image.dart' as img;
import 'package:image_picker/image_picker.dart';
import 'package:latlong2/latlong.dart';

import 'api.dart';
import 'home.dart';
import 'model.dart';
import 'settings.dart';
import 'ui.dart';

Uint8List normalizePhoto(Uint8List raw) {
  if (raw.length > 30 * 1024 * 1024) {
    throw const ApiError('30 MB altı bir fotoğraf seç.');
  }
  final decoded = img.decodeImage(raw);
  if (decoded == null) {
    throw const ApiError('Bu görüntü açılamadı. JPEG veya PNG seç.');
  }
  final fixed = img.bakeOrientation(decoded);
  final maxSide = fixed.width > fixed.height ? fixed.width : fixed.height;
  final resized = maxSide <= 1600
      ? fixed
      : img.copyResize(
          fixed,
          width: fixed.width >= fixed.height ? 1600 : null,
          height: fixed.height > fixed.width ? 1600 : null,
        );
  // Use a new frame so EXIF GPS and device metadata cannot leak in the upload.
  final clean = img.Image(
    width: resized.width,
    height: resized.height,
    numChannels: 3,
  );
  img.compositeImage(clean, resized);
  final bytes = img.encodeJpg(clean, quality: 81);
  if (bytes.length > photoMaxBytes) {
    throw const ApiError('Daha küçük bir fotoğraf seç.');
  }
  return bytes;
}

class MemoryPage extends StatefulWidget {
  const MemoryPage(this.app, {super.key, this.taskId, required this.tiles});
  final BizModel app;
  final String? taskId;
  final bool tiles;
  @override
  State<MemoryPage> createState() => _MemoryPageState();
}

class _MemoryPageState extends State<MemoryPage> with Busy<MemoryPage> {
  final noteController = TextEditingController(),
      place = TextEditingController();
  final latitude = TextEditingController(), longitude = TextEditingController();
  final picker = ImagePicker();
  DateTime date = DateTime.now();
  Uint8List? photo;
  String? demoPhoto;
  LatLng? selected, focus;
  int serial = 0;
  bool manual = false;
  String get dateKey => date.toIso8601String().substring(0, 10);
  @override
  void dispose() {
    noteController.dispose();
    place.dispose();
    latitude.dispose();
    longitude.dispose();
    super.dispose();
  }

  Future<void> choose() async {
    final image = await picker.pickImage(
      source: ImageSource.gallery,
      maxWidth: 1900,
      maxHeight: 1900,
      imageQuality: 90,
    );
    if (image == null) return;
    final bytes = await compute(normalizePhoto, await image.readAsBytes());
    if (mounted) {
      setState(() {
        photo = bytes;
        demoPhoto = null;
      });
    }
  }

  void select(LatLng p, {bool move = false}) {
    if (!mounted) return;
    setState(() {
      selected = p;
      latitude.text = p.latitude.toStringAsFixed(5);
      longitude.text = p.longitude.toStringAsFixed(5);
      if (move) {
        focus = p;
        serial++;
      }
    });
  }

  @override
  Widget build(BuildContext context) => BizPage(
    title: widget.taskId == null ? 'Küçük bir anı ekle' : 'Görevden bir anıya',
    busy: busy,
    children: [
      InkWell(
        onTap: busy ? null : () => run(choose),
        borderRadius: BorderRadius.circular(20),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(20),
          child: SizedBox(
            height: 180,
            child: photo != null
                ? Image.memory(
                    photo!,
                    fit: BoxFit.cover,
                    semanticLabel: 'Seçilen fotoğraf',
                  )
                : demoPhoto != null
                ? Image.asset(
                    'assets/icon.png',
                    fit: BoxFit.contain,
                    semanticLabel: 'Örnek fotoğraf',
                  )
                : ColoredBox(
                    color: pale,
                    child: Center(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(
                            Icons.camera_alt_outlined,
                            size: 30,
                            color: pink,
                          ),
                          const SizedBox(height: 8),
                          body('Bir fotoğraf seç'),
                          body(
                            'Yalnızca seçtiğin fotoğraf paylaşılır',
                            quiet: true,
                          ),
                        ],
                      ),
                    ),
                  ),
          ),
        ),
      ),
      if (widget.app.demo && photo == null && demoPhoto == null)
        action(
          'Örnek fotoğrafı kullan',
          busy ? null : () => setState(() => demoPhoto = 'sample'),
          secondary: true,
        ),
      field(
        'Bu anı nasıl hatırlayalım?',
        noteController,
        hint: 'Bir kahve, güzel bir sohbet…',
        lines: 3,
        max: 500,
      ),
      OutlinedButton.icon(
        onPressed: busy
            ? null
            : () async {
                final result = await showDatePicker(
                  context: context,
                  initialDate: date,
                  firstDate: DateTime(1900),
                  lastDate: DateTime(2100),
                );
                if (result != null && mounted) setState(() => date = result);
              },
        icon: const Icon(Icons.calendar_today_outlined),
        label: Text('Tarih · $dateKey'),
      ),
      field('Yer adı', place, hint: 'Örneğin: sahildeki küçük kafe', max: 120),
      body('Haritadan yer seç'),
      if (!widget.app.demo)
        TextButton.icon(
          onPressed: busy
              ? null
              : () => run(() async {
                  final fix = await widget.app.currentFix();
                  select(LatLng(fix.latitude, fix.longitude), move: true);
                }),
          icon: const Icon(Icons.my_location),
          label: const Text('Konumumu kullan'),
        ),
      SizedBox(
        height: 222,
        child: MapView(
          widget.app,
          tiles: widget.tiles,
          onPick: select,
          selected: selected,
          focus: focus,
          focusSerial: serial,
        ),
      ),
      body(
        selected == null
            ? 'Henüz yer seçilmedi. Haritaya dokun.'
            : '${selected!.latitude.toStringAsFixed(5)}, ${selected!.longitude.toStringAsFixed(5)} · yer seçildi',
        quiet: true,
      ),
      if (widget.app.demo)
        TextButton(
          onPressed: busy ? null : () => select(defaultPoint, move: true),
          child: const Text('Örnek konumu seç'),
        ),
      TextButton(
        onPressed: busy ? null : () => setState(() => manual = !manual),
        child: Text(
          manual ? 'Koordinat alanlarını kapat' : 'Koordinatları elle gir',
        ),
      ),
      if (manual) ...[
        field(
          'Enlem',
          latitude,
          keyboard: const TextInputType.numberWithOptions(
            decimal: true,
            signed: true,
          ),
        ),
        field(
          'Boylam',
          longitude,
          keyboard: const TextInputType.numberWithOptions(
            decimal: true,
            signed: true,
          ),
        ),
        action(
          'Koordinatları uygula',
          busy
              ? null
              : () => run(() async {
                  final lat = double.tryParse(
                    latitude.text.replaceAll(',', '.'),
                  );
                  final lng = double.tryParse(
                    longitude.text.replaceAll(',', '.'),
                  );
                  if (lat == null ||
                      lng == null ||
                      !lat.isFinite ||
                      !lng.isFinite ||
                      lat.abs() > 90 ||
                      lng.abs() > 180) {
                    throw const ApiError('Geçerli bir enlem ve boylam gir.');
                  }
                  select(LatLng(lat, lng), move: true);
                }),
          secondary: true,
        ),
      ],
      feedback(),
      action(
        widget.taskId == null
            ? 'Anıyı birlikte saklayın'
            : 'Anıyı kaydet ve görevi tamamla',
        busy
            ? null
            : () => run(() async {
                final p = selected;
                if (p == null) {
                  throw const ApiError(
                    'Haritadan bir konum seç veya koordinat gir.',
                  );
                }
                final pending = await widget.app.addMemory(
                  note: noteController.text,
                  place: place.text,
                  date: dateKey,
                  lat: p.latitude,
                  lng: p.longitude,
                  jpeg: photo,
                  demoUrl: demoPhoto,
                  taskId: widget.taskId,
                );
                if (context.mounted) Navigator.pop(context, pending);
              }),
        icon: Icons.check,
      ),
      body(
        widget.app.demo
            ? 'Yerel önizlemeye kaydedilir. Gerçek hesaba aktarılmaz.'
            : 'Fotoğraf, not ve seçtiğin yer ortak harita ve albümde görünür.',
        quiet: true,
      ),
    ],
  );
}

class MemoryDetail extends StatefulWidget {
  const MemoryDetail(this.app, {super.key, required this.id});
  final BizModel app;
  final String id;
  @override
  State<MemoryDetail> createState() => _MemoryDetailState();
}

class _MemoryDetailState extends State<MemoryDetail> with Busy<MemoryDetail> {
  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: widget.app,
    builder: (context, _) {
      final entry = widget.app.memories
          .where((m) => m['id'] == widget.id)
          .firstOrNull;
      final mine = entry?['author_id'] == widget.app.userId;
      return BizPage(
        title: 'Birlikte bir anı',
        busy: busy,
        children: [
          if (entry == null)
            body('Bu anı artık kullanılamıyor.')
          else ...[
            Photo(widget.app, entry, height: 310),
            eyebrow(dateLabel(context, val(entry, 'happened_on'))),
            heading(val(entry, 'place'), 32),
            if (entry['moderation_status'] == 'pending')
              body(
                'Fotoğraf inceleme bekliyor. Şu anda yalnızca sen görüyorsun.',
              ),
            body(val(entry, 'note')),
            action(
              'Haritadaki yerine git',
              () => Navigator.pop(context, point(entry)),
              secondary: true,
              icon: Icons.place_outlined,
            ),
            if (mine)
              action(
                'Bu anıyı sil',
                busy
                    ? null
                    : () => run(() async {
                        if (await confirm(
                          context,
                          'Anı silinsin mi?',
                          'Bu anı ortak harita ve albümden kalıcı olarak kaldırılır.',
                          'Evet, anıyı sil',
                        )) {
                          await widget.app.removeMemory(widget.id);
                          if (context.mounted) Navigator.pop(context);
                        }
                      }),
                secondary: true,
                icon: Icons.delete_outline,
              ),
            if (!mine && !widget.app.demo)
              action(
                'Bu anıyı bildir',
                () => open(
                  context,
                  ReportPage(widget.app, kind: 'memory', contentId: widget.id),
                ),
                secondary: true,
              ),
          ],
          feedback(),
        ],
      );
    },
  );
}
