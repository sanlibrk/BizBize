# App Review notes for Biz Bize on Firebase Spark

Biz Bize is a private space for two people. The app supports Turkish, English and German. Two verified accounts connect using a single-use invite code. After pairing, the app opens directly in Chat. Location and Memories are the other tabs.

## Review steps

1. Sign in with the first review account and select English, German or Turkish in Settings. Verify that Chat opens and send a message or share a task. Sign in with the second review account to see it.
2. In Memories, save a dated text note and open the optional calendar to find it. The Spark edition stores text notes and provides no photo upload.
3. In Settings or Location, turn on foreground sharing. Background sharing is a separate choice and lets the paired person see the last reported location when the app is in the background. Sharing is off initially, and Chat and Memories remain available without a location grant.
4. Select Stop sharing. This revokes sharing and removes the last stored location.
5. Open a partner message or note to report it. Settings also provides safety, blocking and support controls. Blocking closes access to the shared space for both accounts.
6. Use a disposable account to test Delete my account. The action is available in Settings and during signup before pairing. A fresh sign-in may be required. Deletion removes the account and its own content from the last shared space, and closes the space to both members.

The welcome screen also offers a local preview with sample people and locations. Review accounts are needed to exercise Firebase.

## App Store Connect

Provide verified, paired accounts and the reviewer contact details privately in App Store Connect. Use a separate disposable account for deletion. Keep Firebase Authentication and Firestore available throughout review.
