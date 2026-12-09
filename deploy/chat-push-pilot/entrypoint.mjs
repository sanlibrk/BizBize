import { readFile } from 'node:fs/promises';

function pilotProject(project) {
  return typeof project === 'string' && /^biz-bize-push-pilot-[a-z0-9]{4,10}$/.test(project);
}

function refuse() {
  console.error('Push pilot not started: explicitly enable it and mount a separate pilot project service identity.');
  process.exitCode = 1;
}

const { BIZBIZE_PUSH_FIREBASE_PROJECT: project, BIZBIZE_PUSH_EXPO_ACCESS_TOKEN: expo,
  BIZBIZE_RUN_PRIVATE_PUSH_RELAY: enabled, GOOGLE_APPLICATION_CREDENTIALS: credentialPath } = process.env;

if (enabled !== 'true' || !pilotProject(project) || !expo?.trim() ||
    credentialPath !== '/run/secrets/firebase-pilot.json' ||
    process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST) {
  refuse();
} else {
  try {
    const info = JSON.parse(await readFile(credentialPath, 'utf8'));
    if (info?.type !== 'service_account' || info.project_id !== project ||
        typeof info.client_email !== 'string' ||
        !info.client_email.endsWith('@' + project + '.iam.gserviceaccount.com')) {
      refuse();
    } else {
      await import('../../services/chat-push/run-relay.mjs');
    }
  } catch {
    // Do not include a Firebase stack trace, key file, address, or token in provider logs.
    refuse();
  }
}
