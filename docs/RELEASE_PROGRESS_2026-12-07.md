# Yayın devam kaydı · 2026-12-07

**Güncel durum:** BizBize Hasbihal `0.1.0 (2)` Apple inceleme kuyruğunda. Önceki bölümler tarihsel doğrulama kayıtlarıdır; son durum en alttadır.

Başlangıç: `ios/firebase-spark-notes`, `e95f0ca8ee0675d59d13e4205241e48560ba042c`. İzin ve yayın belgesi hazırlığı GitHub'a `980293afd142c366255da5b65424029aed907477` commit'iyle gönderildi. EAS oturumunun doğrulanmasından sonra yapılan yerel owner/proje bağlantısı değişikliği bu commit'ten sonradır; bu değişiklik için ayrıca yapılan kontroller aşağıda ayrılmıştır. Gizli anahtarlar, oturum verileri ve inceleme parolaları depoya eklenmez.

## Tamamlanan yerel doğrulamalar

| Kontrol | Sonuç |
|---|---|
| `npm ci --no-audit --no-fund` | Geçti |
| `npm run lint` | Geçti; son izin yapılandırmasıyla tekrarlandı |
| `npm run typecheck` | Geçti; son izin yapılandırmasıyla tekrarlandı |
| `npm run test:release` | 7 geçti |
| `npm test` | 15 geçti, emülatöre bağlı 2 test atlandı |
| Spark Firestore emülatör testi | Ayrı çalıştırıldı, 1 senaryo geçti; dört hesap, özel notlar, konum rızası, bildirim ve engelleme |
| `node scripts/check-native-config.mjs` | Geçti; gereksiz biyometri/hareket izinleri ve kamera/fotoğraf/mikrofon açıklamaları yok |
| iOS prebuild ve üç dilin izinleri | Geçti; [native kanıt](IOS_NATIVE_VERIFICATION.md) |
| `npm run export:ios -- --output-dir dist/ios` | Geçti; 3421 modül, Hermes paketi üretildi. İmzalı IPA değildir |
| `git diff --check` | Geçti |

Spark emülatör portu, Cloud sistem servisiyle çakışan `8085` yerine `8185` olarak ayarlandı. Son yerel düzeltmede `src/lib/firebase.ts` de Spark için `8185`, legacy profil için `8085` seçerek `firebase.spark.json` ile hizalandı. Legacy emülatör yapılandırması değiştirilmedi. GitHub doğrulaması bu dalda da çalışır ve ayrı Spark kural testini içerir; son yerel port/bağlantı düzeltmeleri `980293a` CI sonucundan ayrıdır.

## GitHub doğrulaması

[`47739502889` numaralı Actions çalışması](https://github.com/sanlibrk/BizBize/actions/runs/47739502889), tam `980293afd142c366255da5b65424029aed907477` commit'i için `push` olayıyla çalıştı ve `success` sonucuyla tamamlandı. `application` ve `firebase` işleri başarılıdır: lint, TypeScript, yerel testler, native yapılandırma kontrolü, web/iOS JavaScript exportları, eski Firebase entegrasyonu ve ayrı Spark Firestore kural testi geçti. iOS JavaScript exportu imzalı IPA değildir. EAS bağlantısı için daha sonra değiştirilen yerel `app.json` bu CI çalışmasının kapsamı dışındadır. Bu yerel bağlantıdan sonra `project:info` başarıyla çalıştı. Son yerel EAS bağlantısı/istemci emülatör portu düzeltmeleriyle lint, TypeScript, `test:release`, `npm test` ve native yapılandırma kontrolü yeniden geçti. Bu kontroller canlı üretim bağlantısını doğrulamaz. EAS bağlantısı aşamasındaki `ios:check`, kimlik ve oturumu hazır buldu; o sırada Firebase/ürün/canlı mod ve bundle ID alanları eksikti. Sonraki istemci/EAS üretim kurulumu aşağıdaki güncel tabloda ayrılmıştır. Yeni aday bundle ID ile prebuild yeniden üretildi; native yapılandırma, lint, TypeScript, 7 release testi ve `ios:check` geçti. `ios:check` tüm yapılandırma alanlarını hazır buldu; bu sonuç Apple kaydı/imzası, yönetici erişimi, canlı Spark kuralları veya plan doğrulaması değildir.

## Netleştirilen kararlar

- Fiziksel iPhone testi kullanıcı tercihiyle atlandı. GPS, gerçek izin diyalogları ve arka plan yürütme başarılı test olarak sunulmaz.
- Bildirim ve destek sorumlusu Burak Şanlı; destek `sanlibrk13@gmail.com`. Kullanıcı günlük manuel `sparkReports` kontrolünü ve 24 saat yanıt hedefini doğruladı. Otomatik bildirim yoktur; canlı yönetici erişimi henüz sınanmadı.
- Üç dilin mağaza alanları, ekran görüntüsü planı, App Privacy ve yaş anketi giriş taslakları [gönderim paketinde](APP_STORE_SUBMISSION.md). Bu taslaklar App Store Connect'e kaydedilmedi.

## Erişim ve yayın durumu

| Alan | Gözlenen durum |
|---|---|
| GitHub | Dal okuma/yazma doğrulandı; `980293a` gönderildi ve yukarıdaki CI çalışması başarılı |
| Expo/EAS | CLI `28.2.0` ile `sanli_brk` oturumu başarıyla doğrulandı. Mevcut `@sanli_brk/biz-bize` projesi bulundu |
| Apple Developer / App Store Connect | Kullanıcı hesapların mevcut olduğunu belirtti. Bağlı oturum, Team ID, uygulama kaydı, imzalama yetkisi ve API erişimi doğrulanmadı |
| Tarayıcı | Ortam hazır durumdayken sıfırlama ve tekrar denemeden sonra da `the gaas-browser node_repl sandbox cannot be disabled` ortam hatası sürdü; Apple ve Firebase Console oturumları incelenemedi |
| Bundle ID | Kullanıcı henüz kayıt olmadığını belirtti. Kaynakta aday `com.sanlibrk.bizbize` seçildi ve native dosyalar yeniden üretildi; Apple'da kullanılabilirlik/kayıt, Team ve imzalama doğrulanmadı. Aday kimlikle prebuild, native yapılandırma, lint, TypeScript, 7 release testi ve `ios:check` geçti; bu sonuçlar Apple kaydı/imzasını doğrulamaz |
| EAS projesi | Mevcut proje kimliği `50c9cb19-c56a-4ab0-904f-1f1ffd0a9ab4`; yerel `app.json` owner/proje bağlantısı bu kimlikle güncellendi. `project:info`, lint, TypeScript ve release testleri bu bağlantıdan sonra geçti |
| EAS üretim değişkenleri | İlk sorguda boştu. Sonrasında proje production ortamına dört Firebase istemci alanı ile `EXPO_PUBLIC_FIREBASE_PRODUCT=spark-notes` ve `EXPO_PUBLIC_FIREBASE_USE_EMULATORS=0` eklendi. Canlı sorguda 6 kayıt ve yerel değerlerle eşleşmeleri doğrulandı. Değerler bu belgeye veya Git'e yazılmadı |
| EAS iOS imzalama | Mevcut proje için `iosAppCredentials` sorgusu boş döndü. Bu, Apple hesabının veya sertifikalarının bulunmadığı anlamına gelmez; bu projeye bağlı imza erişimi henüz doğrulanmadı |
| EAS derleme/gönderim geçmişi | Projenin tüm derleme geçmişi ve iOS gönderim geçmişi canlı sorguda boş döndü |
| Firebase | Kullanıcının ekran görüntüsü ve ilettiği `firebaseConfig`, `biz-bize-65c02` projesi ve aynı Web App ID ile eşleşti. İstemci ayarları EAS'a ve Git'in yok saydığı, dosya izni `0600` olan yerel `.env` dosyasına alındı. Yerel dosyada aynı altı değişken bulunur; Analytics veya Storage alanı eklenmedi. CLI yönetici oturumu henüz bağlı değil. `.firebaserc` örnek `demo-yanyana` hedefi olarak korundu; dağıtım hedefi değiştirilmedi |
| Firebase public Hosting kontrolü | `GET https://biz-bize-65c02.firebaseapp.com/__/firebase/init.json` sonucu HTTP 404. Yalnızca herkese açık Hosting istemci yapılandırması bu adreste alınamadı; bu sonuç projenin geçersiz veya mevcut olmadığını göstermez |
| Canlı Firebase Auth | `cloud-auth-check` ilk varsayılan Node denemesinde ağ hatası verdi; `NODE_USE_ENV_PROXY=1` ile tekrarında gerçek projede geçici hesabın oluşturulması, oturum açması ve hesabın silinmesi başarılı oldu. E-posta doğrulaması, eşleşme ve diğer uçtan uca akışlar bu sonuçla doğrulanmaz |
| Canlı Firestore anonim erişim | Proxy ile yapılan kimliksiz `sparkPairs` listeleme isteği HTTP 403 `PERMISSION_DENIED` döndürdü; veri alınmadı. Bu yalnızca anonim isteğin reddidir; dağıtılmış Spark kural sürümünü, yönetici yetkisini, indeksleri veya planı kanıtlamaz |
| Spark üretim ayarları | İstemci ve EAS production alanları tanımlandı; canlı Auth temel bağlantısı çalıştı. Spark planı, dağıtılmış kurallar/indeksler, IAM, moderasyon erişimi ve doğrulanmış iki hesaplı akışlar henüz doğrulanmadı. Storage, messaging veya Analytics yapılandırılmadı. Önceki şifre sıfırlama başarısı kullanıcının aktardığı bilgidir |
| İmzalı iOS build / IPA | Bu devam oturumunda başlatılmadı; EAS geçmişinde derleme yok. Apple'da kayıtlı bundle ID ve imza erişimi henüz doğrulanmadı; canlı Spark servis kontrolleri tamamlanmadı; IPA ve gömülü SDK manifest denetimi bekliyor |
| Ekran görüntüleri | Gerçek iOS çekimleri henüz üretilmedi. Linux'ta iOS Simulator yok; fiziksel cihaz testi atlama tercihi korunur |
| İnceleme hesapları | Üretimde doğrulanmış/eşleşmiş hesaplar ve özel inceleme iletişim bilgileri henüz girilmedi |
| Apple'a yükleme / App Review | Bu oturumda yapılmadı; EAS iOS gönderim geçmişi boş. App Store Connect oturumuna erişilemediği için hizmet içi kayıtlar ayrıca incelenemedi |

`biz-bize-65c02` hedefi yönetici oturumu ve proje erişimiyle doğrulandıktan sonra kurallar için `--config firebase.spark.json --project GERCEK_PROJE --only firestore` açıkça kullanılmalıdır; legacy `firebase.json` bu yayın profilinin yerine dağıtılmaz. Spark planı korunur; ücretli plan veya servis açılmaz.

Expo/EAS erişimi, altı production istemci değişkeni ve gerçek projedeki temel Auth bağlantısı tamamlandı. Sonraki adım, güvenli masaüstü terminali üzerinden kullanıcıya Google CLI ve Apple/EAS kimlik doğrulama kontrolünü devrederek yönetici/imza erişimini bağlamak; parolalar sohbetten alınmaz. Firebase CLI Google girişi ve ardından EAS production imzalama yapılandırması için masaüstü terminali açıldı; kullanıcıdan masaüstünde kontrolü devralması istendi. Devir hazır, girişlerin veya imzalama işleminin başarılı olduğu henüz gözlenmedi. Kimlik bilgileri sohbetten alınmıyor ve oturum verileri yayın kaydına yazılmıyor. Ardından Spark planı/kuralları/indeksleri ve kontrollü akışlar doğrulanır; aday `com.sanlibrk.bizbize` Apple'da kaydedilir ve imzalama hazırlanır. Yeni aday kimlikle native dosyalar yeniden üretildi; native yapılandırma, lint, TypeScript, 7 release testi ve tüm alanları hazır bulan `ios:check` geçti. Bu yerel başarılar canlı plan/kuralları veya Apple imza yetkisini kanıtlamaz. İmzalı build, IPA incelemesi, App Store Connect alanları ve Apple'a gönderim henüz yapılmadı. [Yayın kontrol listesi](RELEASE_CHECKLIST.md) · [Gönderim paketi](APP_STORE_SUBMISSION.md).

Gerçek Firebase istemci ayarlarıyla `npm run export:ios -- --output-dir dist/ios` yeniden geçti (3421 modül). Hermes paketinde hedef proje ve Web App ID bulundu; paylaşılan örnekteki Analytics measurement ID eklenmedi. Bu JavaScript paketi imzalı IPA veya cihaz testi değildir.

## Apple imzalama ve mağaza taslağı

- Apple Developer’da `com.sanlibrk.bizbize` uygulama kimliği doğrulandı. Yeni dağıtım sertifikası ve BizBize’ye özel App Store profili oluşturuldu; sertifika, takım ve paket kimliği eşleştirildi. Başka uygulamaların sertifikaları değiştirilmedi.
- Expo hesabında ücretsiz iOS kotasının kullanılabilir olduğu ve EAS production ortamında altı Firebase istemci değişkeninin tanımlandığı doğrulandı. `104543f` commit’inden `0.1.0 (2)` EAS production derlemesi başlatıldı. Son doğrulanan durum: derleme sürüyor; henüz IPA teslim alınmadı.
- App Store Connect, kullanıcının tercih ettiği **BizBize Hasbihal** mağaza adını kabul etti. iOS taslağı başvuruya hazırlanıyor. Cihazdaki uygulama adı değiştirilmedi. Paket henüz Apple’a yüklenmedi ve inceleme başvurusu gönderilmedi.

## Apple yüklemesi ve inceleme taslağı

- EAS, `104543f` kaynağından üretilen imzalı `0.1.0 (2)` paketini App Store Connect'e yükledi. Apple paketi işledi; paket sürüm taslağına bağlandı. Yükleme için açılan geçici anahtar iptal edildi.
- Mağaza adı **BizBize Hasbihal**; Türkçe, İngilizce ve Almanca metinler ve gizlilik bağlantıları kayıtlı. Sosyal Ağ kategorisi, Apple'ın hesapladığı 18+ yaş derecesi, ücretsiz fiyat ve elle yayın seçeneği doğrulandı. Çin ana karası kullanıcı tercihiyle hariç bırakıldı; diğer 174 bölge seçili.
- App Privacy ve içerik hakları kaydedildi. Üretim Firebase üzerinde sentetik iki hesaba giriş, eşleşme ve örnek mesajın iki tarafta görünmesi doğrulandı. İnceleme erişimi yalnızca App Store Connect'in özel alanına girildi.
- App Store Connect ilk denemede Dynamic Island iPhone ekran görüntüsü istedi. [GitHub Actions 47771051566](https://github.com/sanlibrk/BizBize/actions/runs/47771051566) kapsamında gerçek BizBize iOS uygulaması iPhone 17 Pro simülatöründe çalıştırıldı; örnek sohbet önizlemesinden 1206 × 2622 JPG çekildi. Türkçe, İngilizce (ABD) ve Almanca arayüzlere ait görüntüler, ilgili mağaza diline ayrı ayrı yüklendi. Önizleme örnek veridir; fiziksel iPhone testi olarak sunulmaz.
- **7 Aralık 2026: App Review’a gönderildi.** App Store Connect `0.1.0` için **Waiting for Review** ve **1 Item Submitted** gösterdi. Derleme numarası `2`; mağazada yayın henüz yapılmadı. Onay sonrasında yayın manuel.
