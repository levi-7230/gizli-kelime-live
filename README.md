# Gizli Kelime LIVE — ilk kurulum paketi

Bu paket, TikTok LIVE yorumlarını sunucu tarafında okuyup doğru cevabı ilk yazan kullanıcıya puan veren bir başlangıç uygulamasıdır.

## Önemli sınırlar
- TikTok LIVE Connector resmî TikTok API'si değildir; tersine mühendislikle çalışan, protokol değişikliklerinde bozulabilecek bir projedir.
- Herkese açık canlı yayınlarda kullanıcı adıyla bağlanmayı destekler; canlı yayının gerçekten açık olması gerekir.
- Profil fotoğrafı alanı TikTok'un gönderdiği kullanıcı nesnesinden esnek biçimde aranır. Her yayında/hesapta fotoğraf URL'si gelmeyebilir; bu durumda varsayılan avatar gösterilir.
- Bu proje gerçek TikTok yayınına bağlanıp uçtan uca test edilmiş değildir. Önce test yorumu ile arayüz kontrolü, sonra gerçek canlı yayın bağlantısı yapılmalıdır.
- Soru havuzunda şu an 20 örnek soru vardır; 500 soruluk nihai havuz henüz eklenmemiştir.

## Render'a dağıtım
1. Bu klasörü bir GitHub deposuna yükleyin.
2. Render'da **New > Blueprint** ile depoyu seçin (alternatif: Web Service).
3. `render.yaml` içindeki servis ayarlarını kullanın. Node 20+ gerekir.
4. Render servis ayarlarında `TIKTOK_USERNAME` değerini `user54319464346545444` bırakın veya güncelleyin.
5. `ADMIN_TOKEN` için Render'ın ürettiği gizli değeri kaydedin. Bu değer oyun sayfasındaki yönetici anahtarı alanına yazılır; kimseyle paylaşmayın.
6. Servis yayına çıktıktan sonra `https://SERVIS-ADIN.onrender.com` adresini Android Chrome'da açın.
7. Yönetici anahtarını girip **TikTok yorumlarına bağlan** düğmesine basın.

## Yerelde çalıştırma
Node.js 20+ kurulu bilgisayarda:

```bash
npm install
TIKTOK_USERNAME=user54319464346545444 ADMIN_TOKEN=uzun-bir-gizli-anahtar npm start
```

## Puan ve soru
- Her doğru cevap 10 puan verir. `server.mjs` içindeki `old.points += 10` satırından değiştirilebilir.
- Sorular `server.mjs` içindeki `questions` dizisindedir.
- Cevap kontrolü Türkçe karakterleri ve boşluk/noktalama farklarını normalize eder.

## Android kullanım notu
Oyun ekranı ve yönetici paneli aynı sayfadadır. TikTok canlı yayınını telefonda açıp oyunu aynı telefonda kullanmak için Android'de bölünmüş ekran veya ikinci bir cihaz gerekebilir. Tek telefonla TikTok yayını açıkken oyun ekranını aynı anda göstermek, TikTok uygulamasının arka plana geçiş davranışına bağlıdır.
