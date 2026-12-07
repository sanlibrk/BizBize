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
- [ ] Spark üretim ayarları doğrulandı ve EAS production ortamına tanımlandı. Canlı sorguda proje/hesap production değişkenleri boş döndü; Firebase hedefi henüz doğrulanmadı.
- [ ] Gerçek kayıtlı Apple bundle ID, Team/uygulama kaydı ve imzalama yetkisi doğrulandı. Kullanıcı Apple Bundle ID'nin henüz kayıtlı olmadığını doğruladı. Kaynak varsayılanı hâlâ `com.example.bizbize`; EAS projesindeki iOS imza kaydı sorgusu boş döndü.
- [x] İçerik ve destek sorumlusu, adresi ve günlük kontrol/24 saat yanıt hedefi kullanıcı tarafından doğrulandı.
- [ ] Yetkili operatörün canlı `sparkReports` erişimi ve kontrollü bildirimin incelenmesi doğrulandı; kayıt saklama süreci kararlaştırıldı.
- [ ] İmzalı iOS paketinin gizlilik manifesti, SDK bildirimleri ve izin yerelleştirmeleri incelendi.
- [ ] App Store Connect’te üç dilin metadata ve ekran görüntüleri, yaş derecelendirmesi, App Privacy ve export compliance tamamlandı.
- [ ] İnceleme hesapları ve inceleme iletişim bilgileri özel alanlara girildi.
- [ ] Paket App Store Connect’e yüklendi ve App Review’a gönderildi.

EAS projesinin tüm derleme geçmişi ve iOS gönderim geçmişi canlı sorguda boş döndü. Bu oturumda imzalı derleme, nihai IPA manifest denetimi, Apple'a yükleme veya App Review gönderimi yapılmadı. Apple oturumu tarayıcı ortam hatası nedeniyle incelenemedi. Erişim/proje kimlikleri kesinleşmeden kaynak taslaklarını bu adımların tamamlanması olarak değerlendirmeyin. Özel hesaplar ve parolalar GitHub'a yazılmaz.

[Güncel erişim/yayın kaydı](RELEASE_PROGRESS_2026-12-07.md) · [App Store gönderim paketi](APP_STORE_SUBMISSION.md) · [Mağaza metinleri](APP_STORE_METADATA.md) · [App Privacy](APP_PRIVACY.md)

## GitHub'da doğrulanmış hazırlık

`980293afd142c366255da5b65424029aed907477` için [GitHub Actions çalışması `47739502889`](https://github.com/sanlibrk/BizBize/actions/runs/47739502889) başarıyla tamamlandı; `application` ve `firebase` işleri geçti. Bu CI sonuçları sonraki yerel EAS owner/proje bağlantısı değişikliğini kapsamaz. Yerel bağlantı sonrasında `project:info`, lint, TypeScript ve release testleri ayrıca geçti. `ios:check` EAS kimliği/Expo oturumunu hazır buldu; Firebase, Spark ürün seçimi, canlı mod ve gerçek bundle ID hâlâ eksik. Canlı üretim/imzalama erişimi doğrulanmadı.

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
