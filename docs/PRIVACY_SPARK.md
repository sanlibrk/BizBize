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
