# Sohbette fotoğraf düzenleme (iOS)
Kamera veya galeriden seçilen fotoğraf önizlemede kırpılabilir, küçültülebilir ve yazıyla veya parmakla çizim ve sticker’la işaretlenebilir. Beyaz, siyah ve renkli kalemler ile son çizgiyi geri alma desteklenir. Kırpma alanı değişirse eski işaretler yanlış yere düşmesin diye temizlenir. Yalnızca gönder tuşuna basıldığında düzenlenmiş kopya mevcut özel fotoğraf hattına girer. Galerideki orijinal dosya değiştirilmez. Bu ekran özel sticker oluşturma veya Anılar'daki ekleme ekranından ayrıdır.

Her işaret kırpılmış görüntüye göre normalize edilir; işaret sayısı, nokta sayısı ve çıktı boyutu sınırlandırılır. UIKit çıktıyı JPEG olarak oluşturur ve uygulama mevcut özel fotoğraf doğrulamasını tekrar uygular.

Sticker düğmesiyle katalogdan bir çizim eklenir. Çizim sürüklenebilir, boyutlandırılabilir ve kaldırılabilir. Bu katman da yalnızca gönderilen JPEG’in bir parçası olur.

## Fiziksel cihaz kabulü
- Kamera ve galerideki yatay/dikey birer fotoğrafla kırpma, boyut, yazı ve kalemi deneyin. Galeri orijinalinin değişmediğini doğrulayın.
- Siyah/beyaz ve renkli birer çizgi, bir nokta, geri al ve kırpma değişimini deneyin. Gönderilen kopyayı ikinci cihazdan açıp kalemin önizlemeyle aynı yerde olduğunu kontrol edin.
- Düzenleyiciyi iptal ettiğinizde mesaj gönderilmediğini; izin verilmezse galeri seçiminin kullanılabildiğini doğrulayın.
