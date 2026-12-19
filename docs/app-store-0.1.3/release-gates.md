# BizBize App Store release copy and screenshot handoff

`metadata.json` contains eight locally written drafts: Turkish, US English, German, French, Russian, Arabic, Italian, and Spain Spanish. Turkish keeps **BizBize Hasbihal**; French keeps the approved **BizBize : Chat et Souvenirs**. Other localized titles are proposals and should be checked for availability in App Store Connect. Use the existing verified privacy policy and support URLs; this draft does not invent replacements. Metadata localization and in-app localization are separate: inspect each exact release UI before claiming translated coverage.

## Seven screens per device, not a resized phone set

Capture the same sequence separately on iPhone and iPad, using the actual candidate build, a synthetic paired account, fictional content, and nonidentifiable demo images. No actual account names, personal photos, pairing codes, private messages, location, provisioning information, or notifications. Keep real UI visible and legible; use restrained short headlines in matching store locale.

| # | Headline in TR | Real release view | Safe fallback if the exact feature is not proven |
|---|---|---|---|
| 1 | İkinize ait bir sohbet | Chat header, a few ordinary messages and the composer; no receipt claim unless tested | Use a text-only conversation; choose no status caption |
| 2 | Bir kodla eşleşin | Pairing or code entry with a disposable synthetic code | Show the pre-code pairing page, not a private live invitation |
| 3 | Anları fotoğrafla paylaşın | A normal photo bubble in chat or the in-app photo editor | **Sohbette aradığınızı bulun**: show a search result |
| 4 | Hislerinizi çıkartmalarla anlatın | Sticker panel plus visibly received stock sticker, if delivery works | **Sohbetini kişiselleştir**: show the true appearance panel |
| 5 | Planlarınızı birlikte takip edin | Task drawer with a shared task and clear next action | Use an existing one-person task if both approvals have not passed |
| 6 | Anılarınızı biriktirin | Memories list or calendar with fictional entries | Text-only memories; audio/photo are not implied |
| 7 | Konumu istediğinizde paylaşın | Map with two fictional positions and opt-in state | Show the real opt-in location screen without a simulated live trail |

The first three should sell the product without repeating the same screen. Maintain a readable product-forward hierarchy: text around the UI rather than over crucial interface details. iPad is a real iPad capture, not a phone frame on a larger canvas. Render non-alpha PNG or JPEG, then verify pixel dimensions and order. Apple accepts up to 10 per display size. An accepted iPhone high-resolution portrait is 1320×2868; an accepted 13-inch iPad portrait is 2064×2752 (2048×2732 is an alternative). Check the live App Store Connect slot labels and scaling requirements; current reference describes the Dynamic Island medium requirement and scaling from larger sizes.

## Copy to add only after the release's exact gates pass

- **Media**: “Fotoğraf ve sesli not gönderin. Çıkartmaları sohbetten seçin; fotoğraflarınızı göndermeden önce düzenleyin.” Verify each media item arrives and can be opened from the second account, and microphone/camera/photo permissions and fallback flows work. Remove any unverified media phrase or image independently.
- **Profiles and privacy**: “Profil adınızı ve fotoğrafınızı düzenleyin. Çevrimiçi ve son görülme bilgilerinizi paylaşmak isteyip istemediğinizi siz seçin.” Verify photo, name, and sharing from both devices; do not imply app closure clears status immediately.
- **Receipts**: “Yeni mesajlarda tek tik gönderildi, gri çift tik teslim edildi, mavi çift tik okundu anlamına gelir. Okundu bilgisi paylaşım ayarına bağlıdır.” Verify with two real compatible devices, and do not imply push receipt or an offline device equals delivery. If the implementation only tracks recent/new supported messages, keep that qualification.
- **Notifications**: “Mesaj bildirimlerini ve sesini ayarlayın. Önizlemeyi açarsanız ve iOS izin verirse kısa mesaj metni Bildirim Merkezi’nde görünebilir.” Verify physical locked and unlocked devices and privacy default. Omit content-preview claim while only a pilot pair can receive it. Do not claim every localized push string is translated.
- **Avoid claiming** end-to-end encryption, anonymous use, continuous location tracking, or single-view media. None is asserted by this draft.
- **What's New** must describe changes in the actual reviewed build. The separate draft is conditional on testing revisions it names; remove each unverified clause before upload.
- **Review notes**: Explain pair-code flow and provide two enduring demo logins or another approved full-access demo, separately in private App Review fields. Do not put credentials in repository, public copy, or screenshot imagery. Explain opt-in settings and omit unsupported capabilities. Verify privacy labels and policy against actual SDK/data paths before submission.

## Official references

- [App information: app name and subtitle](https://developer.apple.com/help/app-store-connect/reference/app-information/app-information/)
- [Platform version information: localized listing fields, limits and Review information](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/)
- [Screenshot specifications: formats, sizes and scaling](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/)
- [Available App Store metadata localizations](https://developer.apple.com/help/app-store-connect/reference/app-information/app-store-localizations/)
- [App Store Review Guidelines, accurate metadata and screenshots in use](https://developer.apple.com/app-store/review/guidelines/#accurate-metadata)

Drafted only; no screenshots were rendered, device behavior tested, store fields changed, or submissions made in this assignment.
