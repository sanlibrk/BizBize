# BizBize Hasbihal 0.1.2 · App Review preparation

**Internal working draft.** Do not submit this copy or enable features until the exact archive, release backend, privacy disclosures and moderation procedures have been checked. This does not describe the current public release.

## Reviewer walkthrough

1. Sign in with review account A on the first device and B on the second. Both accounts must be verified and initially unpaired. On either account, confirm that **Create invite code** and **Enter partner’s code** are simultaneously available. Generate a code on A; on B enter that code and open Chat. The alternate code on B is not needed. An invalid code must not clear a pending invite or join a different account.
2. Sign in again with account A on a second device as needed. The existing partner and conversation must open without a new code. Send distinct text from both A sessions and confirm that B receives both. Never use real customer accounts for this check.
3. Touch and hold a partner message and select **Reply**. Then swipe another message right; the quoted message is shown and the composer receives focus without sending. On a hardware keyboard, verify focus instead of requiring the software keyboard. Test with a short viewport and while scrolled in the conversation.
4. Use the composer to select one photo from the system picker or to take one using the camera. Check cancel and preview; nothing is shared until sent. Record, preview and send an audio message. B can view/play the sent attachment; the app does not reuse it as a memory automatically. Where supported, verify the permissions-denied path and that text messaging still works.
5. In Memories, create a dated card with harmless sample media and a note. The photo, date, note and audio control can be seen in list order. Verify B's view and test text-only cards and calendar filtering.
6. In Settings, check the sharing controls for status and read receipts. To test read receipts, open the actual conversation and bring the message into view; mere receipt/background notification must not acknowledge it. The typing indicator belongs to the chat screen and sends no notification. Check both partners' approval indicators on a shared task.
7. Use separate, disposable test accounts for **Report**, **Block**, and **Delete my account**. Blocking must remove access to the shared space and prevent the same pair from reconnecting. Verify that reporting does not attach private media without a clear affirmative choice. Confirm a responsible operator can review, act on and clean up a synthetic report before relying on the flow in production.
8. Location sharing is optional and off by default. Test foreground and separate background permission. Stopping sharing removes the last location; other features remain usable without location permission.

## Do not submit until verified

- Put tested, isolated review credentials and a valid contact into the private App Store Connect fields only. Reserve extra disposable accounts for blocking and deletion. No personal chats, tasks, audio, photos, locations, tokens or credentials in evidence or GitHub.
- Release data access tested against the exact deployed rules, and production settings keep billing off. Reconfirm old-client access to existing records and fail gracefully when free quota is exhausted. Native QA covers the exact signed product, including attachment capture and playback not demonstrated by static screenshot fixtures.
- Check the public privacy policy, localized in-app terms/support, localized native permission purposes, age rating, and accurate App Privacy disclosures (including photos, audio, messages and any location/identifiers processed). Do not present the service as end-to-end encrypted.
- Review filtering, user reporting, operator response and content removal workflow under section 1.2. Pair-only access, byte limits and removal of photo metadata are not objectionable-content filters.
- Upload actual product screenshots for phone and tablet with synthetic data. Report supported operating systems and Apple silicon Mac availability only if verified. Do not promise Intel Mac support.

Sources: [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/), [App Privacy Details](https://developer.apple.com/app-store/app-privacy-details/), and [Screenshot Specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/).
