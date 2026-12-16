<div align="center">

<img src="assets/icon.png" alt="Biz Bize uygulama simgesi" width="96" />

# Biz Bize

**İkinize özel sohbet, anılar ve isteğe bağlı konum paylaşımı.**

Firebase Spark · iPhone ve iPad yayın adayı · 8 arayüz dili

[Yayın kontrolü](docs/RELEASE_CHECKLIST.md) · [Firebase Spark](docs/FIREBASE_SPARK.md) · [Mağaza metinleri](docs/APP_STORE_METADATA.md) · [Gizlilik](docs/PRIVACY_SPARK.md) · [Destek](docs/SUPPORT_SPARK.md)

</div>

## Uygulama hakkında

Biz Bize, iki kişinin tek kullanımlık davet koduyla eşleştiği özel bir alan. E-posta doğrulaması ve eşleşme tamamlandığında doğrudan **Sohbet** açılır. Konum ve Anılar alt menüden erişilebilir.

## 0.1.2 (11) · yayın adayının kapsamı

| Alan | Adaydaki çalışma |
|---|---|
| Özel sohbet | Davet oluşturma/girme, sağa kaydırarak yanıtlama, fotoğraf ve ses; ilk 15 dakikada metni düzenleme veya herkesten silme, cihazdan gizleme, metni kopyalama |
| Çıkartmalar | 333 özgün Rex ve Teddy çizimi, kategori, arama ve son kullanılanlar; fotoğraftan kişisel çıkartma üretimi ve kendi kategorilerini oluşturma |
| Konum ve Anılar | Açık izinle paylaşım; isteğe bağlı arka plan güncelleme; tarih, fotoğraf, not ve ses içeren anı kartları |
| Profil ve ayarlar | Rex, Teddy veya profil fotoğrafı; 11 sohbet arka planı, açık/koyu/sistem görünümü, 8 arayüz dili |
| Bildirimler | 7 özgün ses dosyası, sistem sesi veya sessiz modu; isteğe bağlı mesaj önizlemesi. Canlıya açılması, uyumlu kurallar ve bildirim hizmetinin doğrulanmasına bağlı. |
| Güvenlik | İçerik bildirme, partner engelleme, hesap silme, eşleşme bazlı erişim; [tek görünümlük fotoğraf](docs/VIEW_ONCE_PHOTOS.md) prototipi adayda kapalı |

Bu dal **yayın adayı kaynak koddur**, App Store'da yayında olduğu anlamına gelmez. [Gizlilik ve veri akışı](docs/APP_PRIVACY.md) · [Kabul testleri](docs/CHAT_INTERACTION_RELEASE_QA.md) · [Mağaza metni taslağı](docs/APP_STORE_0_1_2_DRAFT.md)

[Ana daldaki PostgreSQL geliştirme sürümü, Android ve akademik belgeler](https://github.com/sanlibrk/BizBize/tree/main) bu adaya dahil değildir.

## Hızlı başlangıç

Node.js 22.18 veya üzerini kullanın.

```bash
git clone --branch ios/0.1.2-build11-candidate https://github.com/sanlibrk/BizBize.git
cd BizBize
npm ci
EXPO_PUBLIC_FIREBASE_PRODUCT=spark-notes npm run web
```

Karşılama ekranında **Örnek dünyayı keşfet** seçeneğiyle yerel önizlemeyi açın. Canlı hesaplar için [Firebase Spark kurulumuna](docs/FIREBASE_SPARK.md) bakın.

## Teknoloji ve proje yapısı

Expo · React Native · TypeScript · Expo Router · Firebase Authentication · Firestore.

| Dizin | İçerik |
|---|---|
| `src/app/` | Ekran rotaları ve açılış akışı |
| `src/screens/`, `src/components/` | Uygulama ekranları ve ortak arayüz |
| `src/features/daily-memories/` | Tarihli notlar ve takvim |
| `src/i18n/`, `locales/` | Uygulama çevirileri ve iOS izin metinleri |
| `firebase/` | Firestore kuralları, indeksler ve önceki Firebase sürümünün kaynakları |
| `scripts/`, `tests/` | Yayın hazırlığı ve otomatik doğrulama |
| `docs/` | Ürün, gizlilik ve yayın belgeleri |

## Geliştirme komutları

```bash
npm run lint
npm run typecheck
npm test
npm run test:release
npm run ios:check
```

Firestore emülatörü komutu ve EAS yayın adımları [yayın kontrolü](docs/RELEASE_CHECKLIST.md) belgesindedir.

## Gizlilik ve mevcut sınırlar

Konum paylaşımı varsayılan olarak kapalıdır. Kullanıcı paylaşımı durdurduğunda son sunucu kaydı kaldırılır. Hesap silme ve içerik bildirme uygulama içinden başlatılır. Diller, izinler ve App Store veri beyanı için ilgili belgelere bakın. [Diller](docs/APP_LANGUAGES.md) · [Gizlilik](docs/PRIVACY_SPARK.md) · [App Privacy](docs/APP_PRIVACY.md)

## Katkı ve sorun bildirimi

Uygulama kodu, testler ve güncel yayın belgeleri bu GitHub dalında tutulur. Üretim kimlik bilgileri ve inceleme hesapları ilgili hizmetlerin özel ayarlarında tutulur. [Katkı rehberi](CONTRIBUTING.md) · [GitHub Issues](https://github.com/sanlibrk/BizBize/issues)

## Lisans

[MIT](LICENSE)
