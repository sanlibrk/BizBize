import {applicationDefault, deleteApp, initializeApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {makeScheduledExpiry} from '../../services/view-once/scheduled-expiry.mjs';

const projectId = process.env.BIZBIZE_VIEW_ONCE_EXPIRY_PROJECT;
const target = process.env.BIZBIZE_VIEW_ONCE_EXPIRY_TARGET;
const emulator = process.env.FIRESTORE_EMULATOR_HOST;
if (!projectId || !/^[a-z][a-z0-9-]{4,29}$/.test(projectId) ||
  (target === 'emulator' ? !/^demo-/.test(projectId) || !/^(127\.0\.0\.1|localhost):\d+$/.test(emulator ?? '') :
    target !== 'production' || /^demo-/.test(projectId) || emulator !== undefined ||
    process.env.BIZBIZE_VIEW_ONCE_EXPIRY_ENABLED !== 'true')) {
  console.error('View-once expiry: target configuration refused.');
  process.exit(2);
}
const app = initializeApp({projectId,...(target === 'production' ? {credential:applicationDefault()}:{})});
try {
  console.log(JSON.stringify(await makeScheduledExpiry({db:getFirestore(app),projectId})()));
} catch {
  // Do not log provider errors or paths: they can contain identifiers.
  console.error('View-once expiry: sweep failed.');
  process.exitCode=1;
} finally {
  await deleteApp(app);
}
