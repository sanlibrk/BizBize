from pathlib import Path
import base64, json, os, re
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

# Prefill controlled fields only in the disposable loopback build. Run the
# regular Submit button and real emulator sign-in, but do not use XCTest's
# locale-sensitive typing in a capture suite.
seed = Path("tests/seed-ios-visual-qa.mjs").read_text()
email = re.search(r"user\('([^']+@example\.test)'\)", seed).group(1)
password = re.search(r"const password = '([A-Za-z0-9]+)';", seed).group(1)
auth_source = Path("src/screens/Auth.tsx")
auth = auth_source.read_text()
for field, value in (("email", email), ("password", password)):
    setter = "set" + field.capitalize()
    anchor = f"const [{field}, {setter}] = useState('');"
    assert auth.count(anchor) == 1, f"The auth input changed: {field}"
    auth = auth.replace(anchor, f"const [{field}, {setter}] = useState({json.dumps(value)});")
auth_source.write_text(auth)

# Only in the synthetic simulation bundle: report phase and safe SDK status,
# never capture tokens, identifiers, addresses, chat contents, or documents.
gate = Path("src/lib/watchPairStartup.ts")
code = gate.read_text()
def insert(before, after):
    global code
    assert code.count(before) == 1, before
    code = code.replace(before, after)
insert("  const failed = () => report({ status: 'unavailable' });",
       """  const diagnostic = (phase: string, value: string | boolean | undefined) =>
    console.warn('[BIZQA_PAIR]', phase, value ?? 'unknown');
  const failed = () => report({ status: 'unavailable' });""")
insert("    if (!active || snapshot.metadata.fromCache",
       "    diagnostic('profile-from-cache', snapshot.metadata.fromCache);\n    if (!active || snapshot.metadata.fromCache")
insert("      if (!active || generation !== pairGeneration",
       "      diagnostic('pair-from-cache', pair.metadata.fromCache);\n      if (!active || generation !== pairGeneration")
insert("    }, () => { if (generation === pairGeneration) failed(); });\n  }, failed);",
       """    }, (error) => {
      diagnostic('pair-error', error.code);
      if (generation === pairGeneration) failed();
    });
  }, (error) => {
    diagnostic('profile-error', error.code);
    failed();
  });""")
gate.write_text(code)

# Work around streaming buffering only in this disposable simulator build.
# Keep the real Firebase authentication, listeners and security rules.
firebase_source = Path("src/lib/firebase.ts")
code = firebase_source.read_text()
before = "{ experimentalAutoDetectLongPolling: true }"
assert code.count(before) == 2, "Firestore transport settings changed"
firebase_source.write_text(code.replace(before, "{ experimentalForceLongPolling: true }"))
