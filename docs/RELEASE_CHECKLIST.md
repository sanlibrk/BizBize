# TestFlight ve App Store yayın hazırlığı

## Kaynakta tamamlananlar

- [x] Sohbet açılışı, Konum ve Anılar sekmeleri, tarihli metin notları ve isteğe bağlı takvim.
- [x] Türkçe, İngilizce ve Almanca uygulama metinleri ve iOS konum izin açıklamaları.
- [x] Spark planında Authentication ve Firestore, fotoğrafsız yayın profili.
- [x] Uygulama içi şifre sıfırlama, içerik bildirme, engelleme ve hesap silme.
- [x] Mesaj, görev ve anı notları için temel istemci metin filtresi.
- [x] Spark veri beyanı taslağı, üç dilde mağaza metinleri, gizlilik ve destek adresleri, inceleme notları.

## Kullanıcının doğruladığı yayın kararları · 2026-12-07

- [x] Fiziksel iPhone testi bu gönderim için atlandı. Gerçek GPS, arka plan yürütme ve cihazdaki izin davranışı başarılı test olarak işaretlenmez; bu tercih ek cihaz onayı gerektirmez. [Kayıt](../DEVICE_TEST_RESULTS.md).
- [x] İçerik bildirimi ve destek sorumluluğunu kullanıcı üstlendi; depodaki geliştirici Burak Şanlı ve destek adresi `sanlibrk13@gmail.com` doğrulandı.
- [x] `sparkReports` kuyruğunun her gün elle kontrol edilmesi ve 24 saat içinde yanıt hedefi doğrulandı. Otomatik bildirim yoktur. Canlı Console erişimi ve fiili işletim ayrıca sınanır. [İşletim](MODERATION.md).

Önceki oturumdaki canlı şifre sıfırlama başarısı kullanıcı tarafından aktarıldı. Bu devam oturumunda aynı canlı testin yeniden çalıştırıldığı veya yeni bir canlı dağıtım yapıldığı anlamına gelmez.

## Yerel iOS doğrulaması

Expo iOS prebuild, uygulamanın `PrivacyInfo.xcprivacy` dosyasını ve Türkçe, İngilizce, Almanca `InfoPlist.strings` dosyalarını üretti. İmzalı paketteki SDK manifestleri ve App Store Connect beyanları aşağıdaki adımlarda doğrulanır.

## Hesap ve dağıtım doğrulaması

- [x] Expo oturumu `sanli_brk` olarak doğrulandı; mevcut `@sanli_brk/biz-bize` EAS projesine erişildi. Proje kimliği `50c9cb19-c56a-4ab0-904f-1f1ffd0a9ab4` yerel yapılandırmaya bağlandı. Sonrasında `project:info`, lint, TypeScript ve release testleri geçti.
- [x] Kullanıcının `biz-bize-65c02` Firebase istemci yapılandırması EAS proje production ortamına alındı: dört Firebase alanı, Spark ürün seçimi ve emülatörün kapalı olması. Canlı sorguda altı kaydın yerel ayarlarla eşleştiği doğrulandı; değerler Git'e yazılmadı.
- [x] Gerçek Firebase Auth projesinde geçici hesap oluşturma, oturum açma ve hesabı silme, Node proxy desteğiyle geçti.
- [ ] Spark planı, hedef projenin yönetici erişimi, dağıtılmış Spark kuralları/indeksleri ve doğrulanmış iki hesaplı akışlar doğrulandı. Anonim Firestore listeleme isteğinin 403 ile reddi bu kontrollerin yerine geçmez.
- [ ] Gerçek kayıtlı Apple bundle ID, Team/uygulama kaydı ve imzalama yetkisi doğrulandı. Kullanıcı Apple Bundle ID'nin henüz kayıtlı olmadığını doğruladı. Kaynakta aday `com.sanlibrk.bizbize` seçildi; Apple kaydı/kullanılabilirliği doğrulanmadı. EAS projesindeki iOS imza kaydı sorgusu boş döndü. Native dosyalar yeniden üretildi; yeni kimlikle native yapılandırma, lint, TypeScript, 7 release testi ve tüm alanları hazır bulan `ios:check` geçti. Bu yerel kontroller Apple kaydı veya imzasının doğrulaması değildir.
- [x] İçerik ve destek sorumlusu, adresi ve günlük kontrol/24 saat yanıt hedefi kullanıcı tarafından doğrulandı.
- [ ] Yetkili operatörün canlı `sparkReports` erişimi ve kontrollü bildirimin incelenmesi doğrulandı; kayıt saklama süreci kararlaştırıldı.
- [ ] İmzalı iOS paketinin gizlilik manifesti, SDK bildirimleri ve izin yerelleştirmeleri incelendi.
- [ ] App Store Connect’te üç dilin metadata ve ekran görüntüleri, yaş derecelendirmesi, App Privacy ve export compliance tamamlandı.
- [ ] İnceleme hesapları ve inceleme iletişim bilgileri özel alanlara girildi.
- [ ] Paket App Store Connect’e yüklendi ve App Review’a gönderildi.

EAS projesinin tüm derleme geçmişi ve iOS gönderim geçmişi canlı sorguda boş döndü. Bu oturumda imzalı derleme, nihai IPA manifest denetimi, Apple'a yükleme veya App Review gönderimi yapılmadı. Apple oturumu tarayıcı ortam hatası nedeniyle incelenemedi. Kullanıcının Google CLI girişi ve ardından EAS production imzalama için kontrolü devralacağı masaüstü terminali hazırlandı; bu devir henüz giriş/imza başarısı değildir. Erişim/proje kimlikleri kesinleşmeden kaynak taslaklarını bu adımların tamamlanması olarak değerlendirmeyin. Özel hesaplar ve parolalar GitHub'a yazılmaz.

[Güncel erişim/yayın kaydı](RELEASE_PROGRESS_2026-12-07.md) · [App Store gönderim paketi](APP_STORE_SUBMISSION.md) · [Mağaza metinleri](APP_STORE_METADATA.md) · [App Privacy](APP_PRIVACY.md)

## GitHub'da doğrulanmış hazırlık

`980293afd142c366255da5b65424029aed907477` için [GitHub Actions çalışması `47739502889`](https://github.com/sanlibrk/BizBize/actions/runs/47739502889) başarıyla tamamlandı; `application` ve `firebase` işleri geçti. Bu CI sonuçları sonraki yerel EAS owner/proje bağlantısı değişikliğini kapsamaz. Yerel bağlantı sonrasında `project:info`, lint, TypeScript ve release testleri ayrıca geçti. EAS bağlantısı aşamasındaki `ios:check` kimlik/oturumu hazır buldu. Sonrasında production istemci alanları tanımlandı ve canlı Auth temel testi geçti; Spark yönetici/plan/kural doğrulaması ve Apple imzalama hâlâ bekliyor. Yeni aday bundle ID ile prebuild, native yapılandırma, lint, TypeScript, 7 release testi ve `ios:check` ayrıca geçti; manuel Apple/plan/dağıtılmış kural doğrulaması henüz yapılmadı.

## Komut sırası

```bash
npm ci
npm run lint
npm run typecheck
npm run test:release
npm test
npx firebase emulators:exec --config firebase.spark.json --project demo-biz-spark --only firestore "node --import tsx --test tests/spark-rules.test.ts"
npm run ios:check
npx eas-cli@latest build --platform ios --profile production
npx eas-cli@latest submit --platform ios --profile production
```

EAS production ortamında `EXPO_PUBLIC_FIREBASE_PRODUCT=spark-notes`, `EXPO_PUBLIC_FIREBASE_USE_EMULATORS=0`, gerçek Firebase istemci alanları, kayıtlı bundle identifier ve EAS proje kimliği kullanılır. Yapılandırma alanları için [Spark rehberine](FIREBASE_SPARK.md) bakın.

EAS Submit paketi App Store Connect’e iletir. Apple incelemesine gönderme ve mağaza yayını App Store Connect’te yönetilir.
