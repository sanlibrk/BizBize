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


## Private preparation checklist

- Account A and B must be email-verified and already paired. Confirm both passwords immediately before submission, leave location sharing off, and include harmless sample messages, a task and a dated note.
- Prepare a separate disposable account for account deletion so deletion does not remove the main review access. Check that reviewer access stays valid for the whole review period.
- Enter the first account in App Store Connect's sign-in fields and the second/disposable account details in its private Review Notes. Never commit email/password pairs, Auth tokens or service account keys to GitHub.
- Enter the review contact's first/last name, phone and email in the private contact fields. The repository identifies the developer as Burak Şanlı and support as `sanlibrk13@gmail.com`; the required phone and service-side contact values remain to be confirmed.
- Confirm that `sparkReports` can be reviewed by the responsible operator. The user confirmed daily manual checks and a 24-hour response target on 2026-12-07; the app does not send automatic report alerts. Keep operational evidence private.

This file is prepared review copy. It does not confirm creation of review accounts, App Store Connect entry, a signed build upload or submission to App Review.
