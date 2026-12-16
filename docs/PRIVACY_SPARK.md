# Gizlilik · Biz Bize (fotoğrafsız iOS sürümü)

E-posta/hesap kimliği, eşleşme ilişkisi, sohbet, görevler ve tarihli anı notları Firebase Authentication ve Cloud Firestore ile işlenir. Bu sürümde fotoğraf yükleme, reklam veya reklam takibi yoktur.

Konum başlangıçta kapalıdır. Yalnızca izin verildiğinde son ölçüm eşleştiğiniz kişiye açılır. Arka plan paylaşımı ayrı seçilir. Kapatmak son ölçümü kaldırır. Konum geçmişi tutulmaz. Harita altyapısı bağlantı bilgileri alabilir.

Mesajlar uçtan uca şifreli değildir. Uygun yetkililer bir güvenlik bildirimini inceleyebilir. Bildirilen metin, neden, ek açıklama ve ilgili kimlikler özel kuyruğa gider; konum kopyalanmaz. Engelleme yeniden eşleşmeyi önler. Eşleşmenin bitirilmesi ortak alanı iki kişi için kapatır. Hesap silme, Auth ve özel kullanıcı kaydını ve son eşleşmedeki kendi içeriklerini kaldırır. Güvenlik kayıtları ve sağlayıcı günlükleri ayrı yönetilir. [Veri erişimi, silme ve destek](SUPPORT_SPARK.md).

### Bağlantı ve güvenlik kayıtları

Firebase Authentication, kayıt ve oturum açma sırasında kötüye kullanımı önlemek ve kimlik doğrulamayı güvenli tutmak için IP adresi ve tarayıcı/istemcinin teknik bilgilerini kullanır. Firebase, kaydedilen IP adreslerini birkaç hafta sakladığını belirtir. Bunlar reklam veya reklam takibi için kullanılmaz. [Firebase gizlilik ve güvenlik açıklaması](https://firebase.google.com/support/privacy#data_processing_information).

## English

BizBize Hasbihal processes email addresses, account identifiers, pair membership, private messages, tasks and dated text memories with Firebase Authentication and Cloud Firestore. This version does not upload photos, show ads or track users for advertising. Firebase Authentication uses IP and client details to protect signup and login from abuse and says it retains logged IP addresses for a few weeks. The map service can receive connection information.

Location sharing starts off. If you permit it, only your paired partner can see the last reported location. Background sharing is a separate choice. Turning sharing off removes the latest location; there is no location history.

Messages are not end-to-end encrypted. Authorized moderators can review security reports. Reports include the reported text, reason, optional details and relevant identifiers; they do not copy location. Blocking prevents pairing again. Ending the pairing closes the shared space to both people. Deleting an account removes its Firebase Auth and private profile, and its authored content in the most recent shared space. Security reports and service-provider logs are managed separately. [Data access, deletion and support](SUPPORT_SPARK.md).

## Deutsch

BizBize Hasbihal verarbeitet E-Mail-Adressen, Kontokennungen, Paarmitgliedschaften, private Nachrichten, Aufgaben und datierte Textnotizen mit Firebase Authentication und Cloud Firestore. Diese Version lädt keine Fotos hoch, zeigt keine Werbung und verwendet kein Werbetracking. Firebase Authentication nutzt IP-Adressen und technische Clientdaten zum Schutz von Registrierung und Anmeldung vor Missbrauch. Laut Firebase werden protokollierte IP-Adressen einige Wochen gespeichert. Der Kartendienst kann Verbindungsdaten erhalten.

Die Standortfreigabe ist zunächst ausgeschaltet. Wenn du sie gestattest, sieht nur die mit dir verbundene Person den zuletzt gemeldeten Standort. Die Freigabe im Hintergrund ist separat wählbar. Beim Ausschalten wird der letzte Standort entfernt. Es wird kein Standortverlauf gespeichert.

Nachrichten sind nicht Ende-zu-Ende-verschlüsselt. Berechtigte Personen können Sicherheitsmeldungen prüfen. Eine Meldung umfasst gemeldeten Text, Grund, optionale Angaben und zugehörige Kennungen, jedoch keine Kopie des Standorts. Eine Blockierung verhindert eine erneute Verbindung. Beim Beenden der Verbindung verlieren beide den Zugang zum gemeinsamen Bereich. Die Kontolöschung entfernt das Firebase-Auth-Konto, das private Profil und eigene Inhalte aus dem letzten gemeinsamen Bereich. Sicherheitsmeldungen und Dienstanbieterprotokolle werden separat verwaltet. [Datenzugriff, Löschung und Support](SUPPORT_SPARK.md).

### Sesli mesajlar (özellik açık olan sürümlerde)
Mikrofon yalnız kayıt düğmesine dokunduğunda izin ister. Uygulama arka planda kayıt veya oynatma yapmaz. Gönderilmemiş ses Firestore'a iletilmez. Gönderilen kısa ses, hesaba bağlı sohbet mesajıyla birlikte saklanır ve aktif eşleşmedeki partnerin tarafından dinlenebilir. Eşleşme kapanınca partnerin sesine erişim sona erer; kendi kayıtların mevcut hesap silme veya yeniden eşleşme temizliğinde diğer kendi mesajlarınla birlikte kaldırılır. Güvenlik bildirimleri sesin kendisini kopyalamaz; bildirim ilgili mesajı ve genel etiketi tanımlar. Ses verisi reklam, izleme veya kişiselleştirme için kullanılmaz.

### Sohbet durumları
Çevrimiçi, son görülme ve okundu bilgisi ayrı ayrı açılabilir. Kullanıcı kimliğine ve aktif eşleşmeye bağlı kısa durum kayıtlarını yalnız eşleştiğin kişi görebilir. Yazıyor bilgisi yalnız açık sohbette görünür, taslak metni içermez ve bildirim göndermez. Bu bilgiler reklam veya izleme için kullanılmaz.

### Chat status
Online status, last seen, and read receipts can each be enabled separately. Short status records are linked to the account and current pairing and visible only to the matched partner. Typing is shown only in the open chat, does not contain draft text, and sends no notification. No status data is used for ads or tracking.

### Chat-Status
Online-Status, letzte Aktivität und Lesebestätigungen lassen sich getrennt einschalten. Nur die aktuell verbundene Person kann die mit dem Konto und der Verbindung verknüpften Statusdaten sehen. Die Tippanzeige erscheint nur im offenen Chat, enthält keinen Entwurfstext und sendet keine Benachrichtigung. Die Statusdaten werden nicht für Werbung oder Tracking genutzt.

Sesli anılar ayrıca doğrudan Anılar bölümünde oluşturulabilir. Taslak yalnızca cihazda kalır; anı kaydedilince kısa ses notla birlikte saklanır. Anının sahibi kaydı değiştirebilir veya kaldırabilir. Sohbet kayıtları Anılar’a otomatik aktarılmaz.
