#!/usr/bin/env python3
"""Patch only a disposable CI checkout. This fixture must never enter a release archive."""
from pathlib import Path
import os

if os.environ.get("BIZBIZE_STORE_CAPTURE_FIXTURE") != "ci-simulator-only":
    raise SystemExit("Refusing to add a screenshot fixture outside simulator CI.")
file = Path("src/app/index.tsx")
source = file.read_text()
before = "  if (app.startup === 'sign-in') return <Auth />;"
if source.count(before) != 1:
    raise SystemExit("Could not locate exactly one existing sign-in route branch.")
after = """  if (app.startup === 'sign-in') return <View style={{ flex: 1 }}>
    <Auth />
    <Pressable accessible accessibilityRole="button" testID="store-capture-pairing"
      onPress={() => setStorePairing(true)} style={{ padding: 12 }}>
      <Text>Mağaza çekimi: eşleşme</Text>
    </Pressable>
  </View>;"""
switch = """  const [storePairing, setStorePairing] = React.useState(false);
  if (storePairing && !app.preview) return <Pairing />;"""
source = (source.replace("ActivityIndicator, View", "ActivityIndicator, Pressable, Text, View")
          .replace("  const app = useApp();", "  const app = useApp();\n" + switch)
          .replace(before, after))
file.write_text(source)

notes = Path("src/features/daily-memories/useDailyMemories.ts")
code = notes.read_text()
needle = "  const [sample, setSample] = useState<DailyMemory[]>([]);"
if code.count(needle) != 1:
    raise SystemExit("Could not find the isolated preview notebook.")
notes.write_text(code.replace(needle, """  const [sample, setSample] = useState<DailyMemory[]>(() => {
    const now = new Date();
    const day = (daysAgo: number) => {
      const at = new Date(now);
      at.setDate(at.getDate() - daysAgo);
      return [at.getFullYear(), at.getMonth() + 1, at.getDate()]
        .map((part, i) => String(part).padStart(i === 0 ? 4 : 2, '0')).join('-');
    };
    return [
      { id: 'store-demo-1', author_id: userId, day: day(0), body: 'Yağmur dinene kadar aynı kahveye sığındık. Sohbetimiz kahveden uzun sürdü.' },
      { id: 'store-demo-2', author_id: 'preview-partner', day: day(2), body: 'Bu akşam birlikte yeni bir yürüyüş yolu keşfettik.' },
    ].map(note => ({ ...note, created_at: now.toISOString(), updated_at: now.toISOString() }));
  });"""))
