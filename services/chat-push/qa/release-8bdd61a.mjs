// services/chat-push/cloudflare-worker-release.mjs
import { DurableObject } from "cloudflare:workers";

// services/chat-push/cloudflare-alarm.mjs
var WINDOW_MS = 7e4;
var POLL_MS = 25e3;
var PAUSE_MS = 3e5;
var MAX_POLLS_PER_UTC_DAY = 3500;
var MAX_EVENTS_PER_UTC_DAY = 250;
var PAGE = 2;
var STATE = "pilot-budget";
var PATH = /^sparkPairs\/([A-F0-9]{12})\/messages\/([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/;
var DAY = /^\d{4}-\d{2}-\d{2}$/;
var isPilotProject = (id) => typeof id === "string" && /^biz-bize-push-pilot-[a-z0-9]{4,10}$/.test(id);
function createPilotAlarm({ storage, enabled: enabled2, readPage, send, now = Date.now, onResult = () => {
} }) {
  if (!storage || typeof enabled2 !== "function" || typeof readPage !== "function" || typeof send !== "function") throw new TypeError("Private pilot dependencies are required");
  let cursor = null, failures = 0, current;
  const arm = async () => {
    if (!enabled2() || current) return;
    await storage.transaction(async (tx) => {
      if (await tx.getAlarm() === null) await tx.setAlarm(now() + 1e3);
    });
  };
  const reserve = async () => storage.transaction(async (tx) => {
    const startedAt = now();
    const day = new Date(startedAt).toISOString().slice(0, 10);
    const stale = await tx.get(STATE);
    if (stale !== void 0 && (!DAY.test(stale?.day) || stale.day > day || !Number.isInteger(stale.polls) || stale.polls < 0 || !Number.isInteger(stale.rows) || stale.rows < 0)) return null;
    const state = stale?.day === day ? stale : { day, polls: 0, rows: 0 };
    if (state.polls >= MAX_POLLS_PER_UTC_DAY || state.rows >= MAX_EVENTS_PER_UTC_DAY) return null;
    await tx.put(STATE, { ...state, polls: state.polls + 1 });
    return { day, startedAt, remaining: MAX_EVENTS_PER_UTC_DAY - state.rows };
  });
  const reserveRows = async ({ day }, count) => storage.transaction(async (tx) => {
    const state = await tx.get(STATE);
    if (state?.day !== day || state.rows + count > MAX_EVENTS_PER_UTC_DAY) return false;
    await tx.put(STATE, { ...state, rows: state.rows + count });
    return true;
  });
  const run = async () => {
    if (!enabled2()) return;
    let delay = POLL_MS;
    try {
      const cap = await reserve();
      if (!cap) {
        delay = PAUSE_MS;
        return;
      }
      const limit = Math.min(PAGE, cap.remaining);
      const rows = await readPage({ after: cursor, minTime: cap.startedAt - WINDOW_MS, limit });
      if (!Array.isArray(rows) || rows.length > limit) throw new Error("Unexpected pilot read");
      if (!await reserveRows(cap, rows.length)) return;
      const counts = { candidate: rows.length, accepted: 0, unconfirmed: 0 };
      for (const row of rows) {
        if (!row?.cursor) continue;
        const m = PATH.exec(row.path ?? "");
        if (!m) {
          cursor = row.cursor;
          continue;
        }
        if (!enabled2() || now() - cap.startedAt > 15e3) break;
        try {
          const status = await send({ pairId: m[1], messageId: m[2] });
          if (status === "accepted-by-transport") counts.accepted++;
          if (status === "transport-unconfirmed") counts.unconfirmed++;
        } catch {
          counts.unconfirmed++;
        }
        cursor = row.cursor;
      }
      failures = 0;
      onResult(counts);
    } catch {
      delay = Math.min(PAUSE_MS, POLL_MS * 2 ** Math.min(++failures, 4));
    } finally {
      if (enabled2()) await storage.setAlarm(now() + delay);
    }
  };
  return { arm, alarm: () => {
    if (!current) current = run().finally(() => {
      current = void 0;
    });
    return current;
  } };
}

// services/chat-push/push-scope.mjs
var RELEASE_PROJECT = "biz-bize-65c02";
function pushScope(projectId, mode = "pilot") {
  if (mode === "pilot" && isPilotProject(projectId)) return Object.freeze({
    queue: "pushPilotQueue",
    dispatch: "pushPilotDispatch",
    relayNames: ["push-relay", "push-relay-v2"]
  });
  if (mode === "release" && projectId === RELEASE_PROJECT) return Object.freeze({
    queue: "pushReleaseQueue",
    dispatch: "pushReleaseDispatch",
    relayNames: ["push-release-relay"]
  });
  throw new TypeError("Invalid notification deployment scope");
}

// services/chat-push/cloudflare-firebase-auth.mjs
var ENDPOINT = "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword";
var KEY = /^AIza[A-Za-z0-9_-]{35}$/;
var UID = /^[A-Za-z0-9_-]{10,128}$/;
function validateIdToken(token, projectId, uid, now) {
  try {
    if (typeof token !== "string" || token.length > 8192) return null;
    const parts = token.split(".");
    if (parts.length !== 3 || parts.some((p) => !/^[A-Za-z0-9_-]+$/.test(p))) return null;
    const claims = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
    const expiry = Number(claims.exp) * 1e3;
    if (claims.aud !== projectId || claims.iss !== "https://securetoken.google.com/" + projectId || claims.sub !== uid || !Number.isSafeInteger(expiry) || expiry <= now || expiry > now + 366e4) return null;
    return expiry;
  } catch {
    return null;
  }
}
function makePilotFirebaseIdToken({ projectId, mode = "pilot", apiKey, email, password, uid, now = Date.now, fetcher = fetch }) {
  const { relayNames } = pushScope(projectId, mode);
  if (!KEY.test(apiKey ?? "") || !UID.test(uid ?? "") || !relayNames.some((name) => email === name + "@" + projectId + ".invalid") || typeof password !== "string" || password.length < 32 || password.length > 128) {
    throw new TypeError("Invalid isolated Firebase pilot identity");
  }
  let cached, pending;
  const get = async () => {
    try {
      const response = await fetcher(ENDPOINT + "?key=" + encodeURIComponent(apiKey), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        redirect: "error",
        body: JSON.stringify({ email, password, returnSecureToken: true }),
        signal: AbortSignal.timeout(7e3)
      });
      if (!response.ok) throw new Error();
      const data = await response.json(), at = now();
      const expiry = validateIdToken(data?.idToken, projectId, uid, at);
      if (data?.localId !== uid || !expiry) throw new Error();
      cached = { token: data.idToken, validUntil: Math.min(expiry, at + 33e5) - 6e4 };
      return cached.token;
    } catch {
      throw new Error("Firebase pilot login failed");
    }
  };
  return () => {
    if (cached && cached.validUntil > now()) return Promise.resolve(cached.token);
    pending ??= get().finally(() => {
      pending = void 0;
    });
    return pending;
  };
}

// services/chat-push/notification-preview.mjs
var strip = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;
var MAX_PREVIEW_CODEPOINTS = 96;
var MAX_PREVIEW_BYTES = 320;
function notificationPreview(text) {
  if (typeof text !== "string" || text.length > 4e3) return void 0;
  const line = text.replace(strip, " ").replace(/\s+/gu, " ").trim();
  if (!line) return void 0;
  const points = Array.from(line);
  const encoder = new TextEncoder();
  const prefix = [];
  let size = 0;
  for (const point of points) {
    const next = encoder.encode(point).length;
    if (prefix.length >= MAX_PREVIEW_CODEPOINTS - 1 || size + next > MAX_PREVIEW_BYTES - 3) break;
    prefix.push(point);
    size += next;
  }
  return prefix.length === points.length ? line : prefix.join("").trimEnd() + "\u2026";
}

// config/chat-push-tones.json
var chat_push_tones_default = {
  system: "default",
  chime: "biz_chime.wav",
  ripple: "biz_ripple.wav",
  spark: "biz_spark.wav",
  dawn: "biz_dawn.wav",
  pulse: "biz_pulse.wav",
  echo: "biz_echo.wav",
  crystal: "biz_crystal.wav",
  rex: "biz_rex.wav",
  teddy: "biz_teddy.wav",
  "biz-bize": "biz_bize.wav",
  cam: "biz_cam.wav",
  ahsap: "biz_ahsap.wav",
  piyano: "biz_piyano.wav",
  damla: "biz_damla.wav",
  kivilcim: "biz_kivilcim.wav",
  esinti: "biz_esinti.wav",
  canim: "biz_canim.wav",
  yorunge: "biz_yorunge.wav",
  fisilti: "biz_fisilti.wav",
  boncuk: "biz_boncuk.wav"
};

// services/chat-push/notification-tones.mjs
function notificationSoundFields(preference) {
  return typeof preference === "string" && Object.hasOwn(chat_push_tones_default, preference) ? { sound: chat_push_tones_default[preference] } : {};
}

// services/chat-push/cloudflare-client-queue.mjs
import { createHash } from "node:crypto";
var ID = /^[a-zA-Z0-9_-]{10,128}$/;
var PAIR = /^[A-F0-9]{12}$/;
var MID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
var TOKEN = /^(ExpoPushToken|ExponentPushToken)\[[A-Za-z0-9_-]{10,200}\]$/;
var LABEL = { tr: "Yeni mesaj\u0131n var.", en: "You have a new message.", de: "Du hast eine neue Nachricht." };
var iso = (t) => new Date(t).toISOString();
function makeClientQueue({ projectId, mode = "pilot", allowContentPreview = false, getIdToken, storage, transport, now = Date.now, fetcher = fetch }) {
  const { queue, dispatch } = pushScope(projectId, mode);
  const path = "projects/" + projectId + "/databases/(default)/documents";
  const root = "https://firestore.googleapis.com/v1/" + path;
  const call = async (suffix, body, optional = false) => {
    const response = await fetcher(root + suffix, {
      method: body ? "POST" : "GET",
      redirect: "error",
      signal: AbortSignal.timeout(4500),
      headers: { Authorization: "Bearer " + await getIdToken(), "Content-Type": "application/json" },
      ...body ? { body: JSON.stringify(body) } : {}
    });
    if (optional && [403, 404, 409, 412].includes(response.status)) return null;
    if (!response.ok) throw Error("Pilot queue request failed");
    return response.json();
  };
  const shape = (d, mid) => {
    if (!d || d.name !== path + "/" + queue + "/" + mid || !MID.test(mid)) return null;
    const f = d.fields ?? {}, pairId = f.pair_id?.stringValue, sender = f.sender?.stringValue, recipient = f.recipient?.stringValue, stamp = f.queued_at?.timestampValue;
    if (!PAIR.test(pairId ?? "") || !ID.test(sender ?? "") || !ID.test(recipient ?? "") || sender === recipient || !Number.isFinite(Date.parse(stamp))) return null;
    return { pairId, sender, recipient, stamp };
  };
  const readPage = async ({ after, minTime, limit }) => {
    if (!Number.isInteger(limit) || limit < 1 || limit > 2) throw Error("Invalid queue limit");
    const structuredQuery = {
      from: [{ collectionId: queue }],
      where: { fieldFilter: { field: { fieldPath: "queued_at" }, op: "GREATER_THAN_OR_EQUAL", value: { timestampValue: iso(minTime) } } },
      orderBy: [{ field: { fieldPath: "queued_at" }, direction: "ASCENDING" }, { field: { fieldPath: "__name__" }, direction: "ASCENDING" }],
      limit
    };
    if (after && Date.parse(after.stamp) >= minTime && MID.test(after.mid)) {
      structuredQuery.startAt = { before: false, values: [{ timestampValue: after.stamp }, { referenceValue: path + "/" + queue + "/" + after.mid }] };
    }
    const rows = await call(":runQuery", { structuredQuery });
    if (!Array.isArray(rows) || rows.length > limit + 1) throw Error("Invalid queue response");
    return rows.flatMap(({ document: d }) => {
      const mid = d?.name?.split("/").at(-1), event = shape(d, mid);
      return event ? [{ path: "sparkPairs/" + event.pairId + "/messages/" + mid, cursor: { mid, stamp: event.stamp } }] : [];
    });
  };
  const send = async ({ pairId, messageId }) => {
    if (!PAIR.test(pairId) || !MID.test(messageId)) return "skipped";
    const fresh = async () => shape(await call("/" + queue + "/" + messageId, void 0, true), messageId);
    const event = await fresh();
    const at = now(), atMs = Date.parse(event?.stamp);
    if (event?.pairId !== pairId || !Number.isFinite(atMs) || atMs > at || at - atMs >= 9e4) return "skipped";
    const limitKey = "quiet:" + createHash("sha256").update(event.recipient).digest("hex");
    if ((await storage.get(limitKey) ?? 0) + 15e3 > at) return "skipped";
    const claimWrites = [{
      update: { name: path + "/" + dispatch + "/" + messageId, fields: {} },
      currentDocument: { exists: false },
      updateTransforms: [{ fieldPath: "claimed_at", setToServerValue: "REQUEST_TIME" }]
    }];
    if (mode === "release") claimWrites.push({
      update: { name: path + "/pushReleaseAccess/" + event.recipient, fields: {
        pair_id: { stringValue: pairId },
        message_id: { stringValue: messageId }
      } },
      updateTransforms: [{ fieldPath: "claimed_at", setToServerValue: "REQUEST_TIME" }]
    });
    const claim = await call(":commit", { writes: claimWrites }, true);
    if (claim?.writeResults?.length !== claimWrites.length) return "skipped";
    const devicePath = "/sparkPushDevices/" + event.recipient;
    const device = await call(devicePath, void 0, true);
    const f = device?.fields ?? {}, token = f.token?.stringValue, lang = f.language?.stringValue;
    if (!TOKEN.test(token ?? "") || f.owner?.stringValue !== event.recipient || f.pair_id?.stringValue !== pairId || !(Date.parse(f.optedInAt?.timestampValue) <= atMs) || !(Date.parse(f.expiresAt?.timestampValue) > now())) return "skipped";
    if ((await fresh())?.stamp !== event.stamp || now() - atMs >= 9e4) return "skipped";
    if (mode === "release" && (f.platform?.stringValue !== "ios" || f.optIn?.booleanValue !== true || f.sessionActive?.booleanValue !== true)) return "skipped";
    let preview, sound = f.soundPreference?.stringValue;
    const consent = f.contentPreviewAt?.timestampValue;
    const reg = f.registration_id?.stringValue;
    if (mode === "release" && allowContentPreview && MID.test(reg ?? "") && Date.parse(consent) <= atMs) {
      const messagePath = "/sparkPairs/" + pairId + "/messages/" + messageId;
      const result = await call(messagePath + "?mask.fieldPaths=body", void 0, true).catch(() => null);
      if (result?.name === path + messagePath && typeof result.updateTime === "string" && Object.keys(result.fields ?? {}).length === 1)
        preview = notificationPreview(result.fields?.body?.stringValue);
      if (preview) {
        const again = (await call(devicePath, void 0, true).catch(() => null))?.fields;
        if (again?.token?.stringValue !== token || again?.registration_id?.stringValue !== reg || again?.owner?.stringValue !== event.recipient || again?.pair_id?.stringValue !== pairId || again?.optIn?.booleanValue !== true || again?.sessionActive?.booleanValue !== true || !(Date.parse(again?.expiresAt?.timestampValue) > now())) return "skipped";
        if (again.contentPreviewAt?.timestampValue !== consent) preview = void 0;
        sound = again.soundPreference?.stringValue;
        if ((await fresh())?.stamp !== event.stamp || now() - atMs >= 9e4) return "skipped";
        if (preview) {
          const unchanged = await call(messagePath + "?mask.fieldPaths=id", void 0, true).catch(() => null);
          if (unchanged?.name !== path + messagePath || unchanged.updateTime !== result.updateTime || unchanged.fields?.id?.stringValue !== messageId || Object.keys(unchanged.fields ?? {}).length !== 1)
            preview = void 0;
        }
      }
    }
    if (now() - atMs >= 9e4) return "skipped";
    await storage.put(limitKey, at);
    try {
      await transport.send({
        to: token,
        title: "BizBize Hasbihal",
        body: preview ?? (Object.hasOwn(LABEL, lang) ? LABEL[lang] : LABEL.tr),
        ...notificationSoundFields(sound),
        data: { type: "chat-message" },
        expiration: Math.floor((atMs + 9e4) / 1e3)
      });
      return "accepted-by-transport";
    } catch {
      return "transport-unconfirmed";
    }
  };
  return { readPage, send };
}

// services/chat-push/expo-transport.mjs
var ENDPOINT2 = "https://exp.host/--/api/v2/push/send";
function makeExpoPushTransport({ accessToken, onTicket, fetcher = fetch }) {
  if (typeof accessToken !== "string" || !accessToken.trim() || typeof onTicket !== "function") {
    throw new TypeError("Push access and a private ticket sink are required");
  }
  return {
    async send(payload) {
      const response = await fetcher(ENDPOINT2, {
        method: "POST",
        redirect: "error",
        headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8e3)
      });
      if (!response.ok) throw new Error("Push provider request was not accepted");
      const data = (await response.json())?.data;
      if (data?.status !== "ok" || typeof data.id !== "string" || !data.id) {
        if (data?.details?.error === "DeviceNotRegistered") {
          await onTicket({ state: "device-not-registered", token: payload.to });
        }
        throw new Error("Push provider did not issue an accepted ticket");
      }
      await onTicket({ state: "accepted", ticketId: data.id, token: payload.to });
    }
  };
}

// services/chat-push/cloudflare-worker-release.mjs
var enabled = (env) => env.BIZ_PUSH_RELEASE_ENABLED === "true" && env.RELEASE_FIREBASE_PROJECT === RELEASE_PROJECT && Boolean(env.RELEASE_EXPO_PUSH_ACCESS_TOKEN && env.RELEASE_FIREBASE_CLIENT);
var objectId = "bizbize-chat-push-release-v1";
var ChatPushRelease = class extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    if (!enabled(env)) return;
    const transport = makeExpoPushTransport({
      accessToken: env.RELEASE_EXPO_PUSH_ACCESS_TOKEN,
      onTicket: async () => {
      }
    });
    const getIdToken = makePilotFirebaseIdToken({
      ...JSON.parse(env.RELEASE_FIREBASE_CLIENT),
      mode: "release",
      projectId: RELEASE_PROJECT
    });
    const handlers = makeClientQueue({
      projectId: RELEASE_PROJECT,
      allowContentPreview: env.BIZ_PUSH_CONTENT_PREVIEW_ENABLED === "true",
      mode: "release",
      getIdToken,
      storage: ctx.storage,
      transport
    });
    this.job = createPilotAlarm({ storage: ctx.storage, enabled: () => enabled(env), ...handlers });
  }
  async ensureAlarm() {
    await this.job?.arm();
  }
  async alarm() {
    await this.job?.alarm();
  }
};
var cloudflare_worker_release_default = {
  async scheduled(_timer, env) {
    if (!enabled(env)) return;
    const binding = env.CHAT_PUSH_RELEASE;
    await binding.get(binding.idFromName(objectId)).ensureAlarm();
  }
};
export {
  ChatPushRelease,
  cloudflare_worker_release_default as default
};
