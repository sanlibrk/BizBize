// Verify the actual main .app resource, not just the Metro preview asset.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const tones = JSON.parse(readFileSync(new URL('../config/chat-push-tones.json', import.meta.url), 'utf8'));

if (process.env.BIZBIZE_CHAT_PUSH_TONES === 'true') {
  const app = process.argv[2];
  assert.ok(app, 'Specify the archived .app directory.');
  for (const file of Object.values(tones).filter(file => file.endsWith('.wav'))) {
    const source = readFileSync(new URL('../assets/notification-tones/' + file, import.meta.url));
    assert.deepEqual(readFileSync(join(app, file)), source, `APNs resource not identical: ${file}`);
  }
  console.log('Notification WAV resources verified in the archived main bundle.');
}
