# Yörünge

Ders çalışmayı daha planlı ve verimli hale getir. Yörünge; haftalık program, soru çözücü, zengin ders notları ve Pomodoro araçlarını bir araya getirerek kendi çalışma düzenini kurmana yardımcı olur.

**Farklı araçlarla kendi ders çalışma yörüngeni oluştur.**

## Özellikler

- Haftalık çalışma programı, geçmiş hafta arşivi ve tekrar kullanılabilir şablonlar
- Program etkinliklerini tikleyerek tamamlanma durumunu ve haftalık ilerlemeyi takip etme
- Programa bağlı ders hedeflerinin yanında kişisel hedef ekleme ve kaldırma
- Fotoğraf ve çizim destekli ders notları
- Pomodoro zamanlayıcısı ve çalışma geçmişi; geçmiş temizlense de haftalık odak toplamı korunur
- Sürükleyerek döndürülebilen 3D yörünge sahnesiyle gezegen keşfi ve araştırma içeren Yörünge Galaksisi
- JSON yedekleme ve geri yükleme
- HTTPS üzerinde yüklenebilir ve çevrimdışı açılabilir PWA
- Ev Wi-Fi ağında, isteğe bağlı tablet sunucusuyla program, Pomodoro, galaksi ve not eşitleme

## Çalıştırma

`home.html` giriş sayfasını bir tarayıcıda açabilir veya GitHub Pages gibi statik bir barındırma hizmetinde yayımlayabilirsin. Galaksi `galaksi.html` adresinde bulunur.

İlk kullanımda Yörünge özelliklerini gösteren kısa tanıtım turu açılır. Tur tamamlandıktan veya kapatıldıktan sonra otomatik tekrar açılmaz; logo menüsünden **Yörünge turu** seçilerek yeniden izlenebilir.

Mobil cihazlar için yedek aktarımı:

- Mobilde **Yedeği paylaş** düğmesini kullan; Android/iOS destekliyorsa sistem paylaşım menüsü açılır.
- Dosyayı WhatsApp, Dosyalar, Drive veya başka bir cihaza aktarabilirsin.
- Yedek dosyası telefonlarda tanınan standart `yorunge-yedek-YYYY-AA-GG.json` adını taşır.
- Yeni cihazda **Dosyadan yedeği yükle** düğmesini kullan ve aynı dosyayı seç.
- Mobil tarayıcı paylaşım dosyalarını desteklemiyorsa JSON dosyası indirme klasörüne kaydedilir.

Program, Pomodoro ve galaksi ilerlemesi tarayıcının yerel depolama alanında, ders notları ise IndexedDB'de tutulur. GitHub Pages üzerinde bu veriler cihazlar arasında eşitlenmez. Ev Wi-Fi ağında eşitleme için isteğe bağlı `sync-server.js` sunucusu kullanılabilir:

1. Android tablette Termux ve Node.js kur.
2. Termux'ta `pkg install git` komutuyla Git'i kur.
3. `git clone https://github.com/Anilatas/yorunge.git` komutuyla depoyu indir, sonra `cd yorunge` ile klasöre geç.
4. `node sync-server.js` komutunu çalıştır. Termux'ta yazan yerel adresi ve eşitleme kodunu not et.
5. Aynı Wi-Fi'daki cihazlarda `http://` ile başlayan bu adresi aç.
6. İlk cihazda hesap aç; diğer cihazlarda kullanıcı adı ve şifreyle giriş yapıp onay beklet.
7. İlk aktarım için mevcut cihazdaki **Yedek indir** dosyasını tablet adresinde **Yedekten yükle** ile geri yükle. Bu işlem hesabın verisini günceller.

İstersen ortak tablet adresine açtığında kullanıcı hesabı sistemi de kullanılabilir:

1. İlk cihazda **Hesap aç** seçeneğini kullan.
2. Aynı kullanıcı adı ve şifreyle başka telefon veya bilgisayardan giriş yap.
3. Yeni cihaz onay bekler.
4. Daha önce onaylı bir cihazda gelen cihaz onayını kabul et.
5. Onay tamamlandıktan sonra bu cihaz otomatik olarak hesap verilerini yükler.

Sunucu ilk çalışmada `data/` klasöründe bir erişim kodu ve ortak veri dosyası oluşturur. `data/` Git dışında tutulur. Sunucuyu yalnızca güvendiğin ev Wi-Fi ağında kullan; modeminde port yönlendirmesi açma. İnternetten herkese açık GitHub Pages adresi tabletle eşitlenmez. Aynı anda birden fazla cihazda yapılan çakışan değişikliklerde uygulama seçim sunar; tablet verisini değiştirmeden önce yedek al. Fotoğraflı notlar aktarılacağı için tablette yeterli boş alan bulundur.

Uygulama yükleme simgesi gezinme çubuğunun sağındadır. Yedek dosyası soru çözücü API anahtarını içermez. Haftalık ilerleme bölümünü daraltabilir ve **Özelleştir** düğmesiyle göstergeleri seçebilirsin.
