// Optional provider adapter. Do not import into the Expo application.
const ENDPOINT = 'https://exp.host/--/api/v2/push/send';

/**
 * Expo push security must be enabled for the project. This function deliberately
 * does not log response bodies, push tokens, or authorization credentials.
 * In production, persist ticket IDs internally to check receipts and expire dead devices.
 */
export function makeExpoPushTransport({ accessToken, onTicket, fetcher = fetch }) {
  if (typeof accessToken !== 'string' || !accessToken.trim() || typeof onTicket !== 'function') {
    throw new TypeError('Push access and a private ticket sink are required');
  }
  return {
    async send(payload) {
      const response = await fetcher(ENDPOINT, {
        method: 'POST',
        redirect: 'error',
        headers: { Authorization: 'Bearer ' + accessToken, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8_000),
      });
      if (!response.ok) throw new Error('Push provider request was not accepted');
      const data = (await response.json())?.data;
      // Single payload -> single ticket. Expo HTTP 200 can still mean a rejected push ticket.
      if (data?.status !== 'ok' || typeof data.id !== 'string' || !data.id) {
        // Return a fixed allowlisted error code to the private sink for invalid token lifecycle.
        if (data?.details?.error === 'DeviceNotRegistered') {
          await onTicket({ state: 'device-not-registered', token: payload.to });
        }
        throw new Error('Push provider did not issue an accepted ticket');
      }
      await onTicket({ state: 'accepted', ticketId: data.id, token: payload.to });
    },
  };
}
