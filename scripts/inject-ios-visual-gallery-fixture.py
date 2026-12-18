from pathlib import Path
import base64, os
assert os.environ.get("EXPO_PUBLIC_FIREBASE_USE_EMULATORS") == "1"
assert os.environ.get("EXPO_PUBLIC_FIREBASE_PROJECT_ID") == "demo-yanyana"
assert os.environ.get("EXPO_PUBLIC_FIREBASE_EMULATOR_HOST") == "127.0.0.1"
assert os.environ.get("BIZBIZE_VISUAL_QA_NATIVE") == "1"
source = Path("src/components/PrivatePhoto.tsx")
text = source.read_text()
anchor = "export async function pickPhoto(kind:'gallery'|'camera', forSticker:Square = false) {"
assert text.count(anchor) == 1, "The shared gallery entry changed; do not capture until revalidated"
jpeg = base64.b64encode(Path("tests/fixtures/visual-fixture.jpg").read_bytes()).decode()
injection = f"""
  // CI-only: supply the predeclared synthetic file instead of opening system Photos.
  // Preserve all app-facing taps, photoFromSource's native processing and editor routing.
  if (kind === 'gallery') {{
    const f = new File(Paths.cache, 'bizbize-ios-visual-synthetic.jpg');
    if (f.exists) f.delete();
    f.create();
    f.write(new Uint8Array(decode('{jpeg}')));
    return photoFromSource({{uri:f.uri,width:480,height:360}}, forSticker);
  }}
"""
source.write_text(text.replace(anchor, anchor+injection))
