/** Firestore commits are atomic. A definitive rules rejection cannot have written
 * either record, so retry the original message without the optional push fields.
 * Do not retry an ambiguous error or send after a sign-out/pair change. */
export async function commitChatMessage(sendWithoutPush: () => Promise<unknown>,
  enqueueWithMessage: (() => Promise<unknown>) | undefined, stillCurrent: () => boolean): Promise<void> {
  if (!enqueueWithMessage) {
    await sendWithoutPush();
    return;
  }
  try {
    await enqueueWithMessage();
  } catch (error) {
    const code = (error as {code?: unknown} | null)?.code;
    if (code !== 'permission-denied' || !stillCurrent()) throw error;
    await sendWithoutPush();
  }
}
