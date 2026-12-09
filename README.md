<div align="center">

<img src="assets/icon.png" alt="Biz Bize uygulama simgesi" width="96" />

# Biz Bize

**İkinize özel sohbet, anılar ve isteğe bağlı konum paylaşımı.**

Firebase Spark iPhone yayın adayı · Türkçe · English · Deutsch

[Yayın kontrolü](docs/RELEASE_CHECKLIST.md) · [Firebase Spark](docs/FIREBASE_SPARK.md) · [Mağaza metinleri](docs/APP_STORE_METADATA.md) · [Gizlilik](docs/PRIVACY_SPARK.md) · [Destek](docs/SUPPORT_SPARK.md)

</div>

## Uygulama hakkında

Biz Bize, iki kişinin tek kullanımlık davet koduyla eşleştiği özel bir alan. E-posta doğrulaması ve eşleşme tamamlandığında doğrudan **Sohbet** açılır. Konum ve Anılar alt menüden erişilebilir.

## Özellikler

| Alan | Spark iPhone sürümü |
|---|---|
| Sohbet | Özel mesajlar, görev gönderme ve görev tamamlama |
| Konum | Partnerin paylaştığı son konum, isteğe bağlı ön ve arka plan paylaşımı, tek dokunuşla durdurma |
| Anılar | Tarihli metin notları, düzenleme ve silme, isteğe bağlı takvim |
| Hesap | Kayıt, e-posta doğrulama, parola yenileme, davetle eşleşme ve hesap silme |
| Güvenlik | Temel metin filtresi, içerik bildirme, partneri engelleme ve eşleşmeyi bitirme |
| Diller | Uygulama içinden Türkçe, İngilizce veya Almanca seçimi |
| Önizleme | Hesapsız örnek içerik ve canlı GPS kullanmadan arayüzü inceleme |

## Güncel teknik durum

Bu dal iPhone için seçilen yayın adayıdır. Firebase Authentication ve Firestore ücretsiz Spark planında çalışır. Fotoğraf yükleme kullanılmaz. Canlı Firebase doğrulamasının kapsamı yayın günlüğünde yer alır. [Yayın günlüğü](docs/RELEASE_PROGRESS_2026-12-07.md)

**App Store kaydı:** BizBize Hasbihal `0.1.0 (2)`, [derlenen kaynak `104543f`](https://github.com/sanlibrk/BizBize/commit/104543f4b1488a21ef0f5a9e7128f846a6ea757c). Son doğrulanmış durum 7 Aralık 2026: `Waiting for Review`. Onay veya mağaza yayını doğrulanmadı. Bu daldaki sonraki belge güncellemeleri yeni bir derleme değildir.

[PostgreSQL kullanan 0.2.0 geliştirme sürümü](https://github.com/sanlibrk/BizBize/tree/main) ve [Flutter Android istemcisi](https://github.com/sanlibrk/BizBize/tree/main/android-flutter) ayrıdır; bu iPhone başvurusuna dahil değildir.

[Ders raporu, PDF ve sunum](https://github.com/sanlibrk/BizBize/tree/main/docs/academic) · [Kanıt ve sınırlılıklar](docs/RELEASE_PROGRESS_2026-12-07.md)

## Hızlı başlangıç

Node.js 22.18 veya üzerini kullanın.

```bash
git clone --branch ios/firebase-spark-notes https://github.com/sanlibrk/BizBize.git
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
