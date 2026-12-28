import type { AboutText } from '@/views/about/aboutText';

export const aboutText: AboutText = {
  page: {
    title: 'ChessViewer Hakkında',
    content: 'Hakkında içeriği',
    sections: 'Hakkında bölümleri',
    loading: 'Değişiklikler yükleniyor…',
    groups: { project: 'Proje', help: 'Yardım', community: 'Topluluk' },
    tabs: {
      about: 'ChessViewer Hakkında',
      changelog: 'Değişiklikler',
      privacy: 'Gizlilik',
      faq: 'SSS',
      contact: 'İletişim',
      contribute: 'Katkı',
      donate: 'Bağış yap',
      thanks: 'Teşekkürler'
    }
  },
  about: {
    lead: 'ChessViewer, klasik veya peri satranç konumları kurmanızı ve bunları baskı ya da ekran için yüksek kaliteli görsellere, kitap için LaTeX koduna dönüştürmenizi sağlayan ücretsiz bir araçtır. Taşları tahtaya dizin, bir stil seçin ve indirin. Kurulum ve üyelik yok; her şey tarayıcınızda çalışır.',
    why: {
      title: 'Neden var?',
      body: [
        'Kitap, makale, YouTube videosu veya öğrencileriniz için bir çalışma kâğıdında temiz bir satranç diyagramına mı ihtiyacınız var? ChessViewer tam bunun içindir: kurduğunuz konumu olabilecek en net ve temiz diyagrama dönüştürür. Bir konumu denetlemek istediğinizde Stockfish klasik satrancı analiz eder, Popeye peri satranç problemlerini çözer; ikisi de tarayıcınızda çalışır. Sizinle oyun oynamaz.',
        'Üstelik tamamen ücretsizdir: rahatsız eden reklam, arka planda sizi izleyen kod veya «Premium’a geçin» penceresi yoktur.'
      ]
    },
    audience: {
      title: 'Kimler için?',
      items: [
        '**Öğretmenler ve antrenörler:** öğrencileri için çalışma kâğıdı veya slayt hazırlayanlar.',
        '**Yazarlar ve blogcular:** makale ve kitaplara baskı kalitesinde (yüksek DPI) görseller ekleyenler.',
        '**YouTuber’lar ve yayıncılar:** video küçük resimleri için özel tahta görselleri hazırlayanlar.',
        '**Problem bestecileri:** Popeye taşları ve koşullarıyla peri satranç problemleri kuran, çözücüyle denetleyen ve baskıya hazırlayanlar.',
        '**Geliştiriciler:** bir FEN dizisini uğraşmadan görsele dönüştürmek isteyenler.'
      ]
    },
    features: {
      title: 'Neler yapabilirsiniz?',
      items: [
        '**Basit kullanım.** Taşı alın, istediğiniz kareye bırakın. Tahtayı çevirin, koordinatları gizleyin veya gösterin; her şey beklediğiniz gibi çalışır.',
        '**FEN desteği.** Elinizde bir FEN dizisi mi var? Yapıştırın, tahta anında güncellensin. Bir sorun varsa ChessViewer dışa aktarmadan önce uyarır.',
        '**Gerçek kalite.** [Diyagramı dışa aktarın](/export): PNG, JPEG veya SVG. Kaliteyi matbaa düzeyine, 1200 DPI’ya kadar çıkarabilirsiniz.',
        '**Toplu dışa aktarma.** Çalışma kâğıdı veya makale için birkaç konum mu gerekiyor? [Toplu dışa aktarma](/advanced-fen) sayfasına en fazla 10 FEN dizisi yapıştırın ve tüm görselleri tek ZIP olarak indirin.',
        '**Peri satranç.** Nötr ve döndürülmüş taşlar, 162 adlandırılmış Popeye taşı, tüm Popeye koşulları ve seçenekleri, Popeye dosyası içe ve dışa aktarma, problemi çözmek için Popeye 4.103.',
        '**LaTeX Stüdyosu.** En fazla 100 konumu kitap ve bültenler için künye, istem ve çözümleriyle LaTeX’e dönüştürün.',
        '**Bilgisayar analizi.** Klasik konumlar için Stockfish 18 veya 19, aday varyantlar ve hamle ağacı; tüm hesaplama cihazınızda yapılır.',
        '**Kendi görünümünüz.** Tahta renklerini ve taş stilini çalışmanıza göre değiştirin.',
        '**Otomatik kaydetme.** Çalışmanız kaybolmaz: konumlar bu cihazda geçmişinize kaydedilir. Arayın, etiketleyin, favorilere ekleyin ve istediğiniz zaman kaldığınız yerden sürdürün.',
        '**Veritabanı araması.** Bir konumun daha önce oynanıp oynanmadığını mı merak ediyorsunuz? Klasik konumu tek tıkla Lichess ve ChessDB’de arayın ya da PDB ve YACPDB’de önceden doldurulmuş aramaya geçin (ikisi de kendi sitesinde oturum açmanızı ister).'
      ]
    },
    account: {
      title: 'Üye olmam gerekiyor mu?',
      body: [
        'Hayır. Siteyi açıp çalışmaya başlayın; her şey tarayıcınızda kalır. Hesap açarsanız konumlarınız ve ayarlarınız telefon ve bilgisayarınız arasında eşitlenir. Verileriniz veritabanında satır düzeyinde güvenlikle korunur; satırlarınızı yalnızca sizin hesabınız okuyabilir. Ek güvenlik için iki adımlı doğrulamayı da açabilirsiniz.'
      ]
    },
    idea: {
      title: 'Arkasındaki fikir',
      body: [
        'ChessViewer tek bir kişinin ihtiyacı için başladı: görsel düzenleyicilerle boğuşmadan ve gereğinden fazlasını yapan yazılıma para ödemeden hızla düzgün bir satranç diyagramı hazırlamak. Başkalarının da buna ihtiyacı olduğu anlaşılınca açık kaynak yapıldı ve herkese sunuldu.',
        'Arkasında bir şirket veya yatırımcı yok. Verileriniz kimseye satılmaz, izleme çerezi yoktur ve burada hiçbir şey ücretli değildir. Kodun tamamı GitHub’dadır: okuyun, kendi bilgisayarınızda çalıştırın veya istediğiniz zaman katkı gönderin.'
      ]
    },
    glance: {
      title: 'Kısaca',
      license: 'Lisans',
      source: 'Kaynak kodu',
      account: 'Hesap ve eşitleme',
      accountValue: 'İsteğe bağlı: veri sizin, tarayıcı sizin'
    }
  },
  contact: {
    lead: 'Proje hakkında bize bir şey iletmek istediğinizde doğru kanalı seçmek ikimizin de işini kolaylaştırır. Kısacası: başkalarının da yararlanabileceği teknik konular için GitHub’ı, yalnızca sizi ilgilendiren konular için e-postayı kullanın.',
    bug: {
      title: 'Hata mı buldunuz, yeni bir fikriniz mi var?',
      body: [
        'Bir şey çalışmıyor mu, yoksa aklınıza «şunu da yapsa ne güzel olurdu» dediğiniz bir fikir mi geldi? En iyi yol GitHub’da issue açmaktır. Hata bildiriyorsanız hangi tarayıcıyı kullandığınızı ve hatanın nasıl oluştuğunu adım adım yazın. Ne kadar ayrıntı verirseniz o kadar hızlı düzeltiriz.'
      ],
      action: 'GitHub’da issue açın'
    },
    question: {
      title: 'Sorunuz mu var, bir şey mi tartışmak istiyorsunuz?',
      body: [
        '«Bunu nasıl yaparım?» veya «şöyle bir özellik eklense?» gibi hata olmayan genel soru ve düşünceler için GitHub Discussions daha uygundur. Açık bir forum gibi düşünün: sorduğunuz soru ve aldığınız yanıt, ileride aynı şeyle karşılaşan başkasına da yardım eder.'
      ],
      action: 'Tartışma başlatın'
    },
    email: {
      title: 'Kişisel konular için (e-posta)',
      body: [
        'Konu yalnızca sizi ilgilendiriyorsa (hesap sorunu, silme isteği veya herkese açık yazmak istemediğiniz kişisel bir konu) doğrudan e-posta gönderebilirsiniz. Olabildiğince hızlı okuyup yanıtlamaya çalışırız.'
      ]
    },
    security: {
      title: 'Ciddi bir güvenlik açığı mı buldunuz?',
      body: [
        'Ciddi bir güvenlik açığı bulduysanız lütfen GitHub dahil hiçbir yerde herkese açık paylaşmayın. Kimse bundan yararlanmadan önce sorunu düzeltmemiz gerekir. Güvenlik bildirimlerini doğrudan e-postamıza gönderin; bunları çok ciddiye alır ve olabildiğince hızlı harekete geçeriz.'
      ],
      action: 'E-postayla gizli bildirin'
    }
  },
  contribute: {
    lead: 'ChessViewer tamamen açık kaynaklıdır ve herkesin gözü önünde gelişir. Kod GitHub’dadır; herkes okuyabilir, kendi bilgisayarında çalıştırabilir ve iyileştirebilir. İnsanların gerçekten kullandığı, çalışan bir projeye katkıda bulunmak istediyseniz burası iyi bir başlangıçtır.',
    tech: {
      title: 'Teknoloji (kaynak kodu)',
      body: [
        'Projenin mimarisi basit ve moderndir: Preact ve TypeScript ile yazılır, Vite ile paketlenir, Sass ile biçimlendirilir. Oturum açma ve eşitleme gibi sunucu işlerini Supabase yürütür. Kod tabanı, yolunuzu kısa sürede bulabileceğiniz kadar açık belgelenmiştir.',
        'Projeyi klonlayıp tek komutla kendi bilgisayarınızda çalıştırabilirsiniz. Satranç tahtası gibi temel özelliklerin hiçbiri gizli bir API anahtarı gerektirmez. Supabase anahtarları yalnızca oturum açma ve bulut özellikleri için gerekir; onlar da isteğe bağlıdır.'
      ],
      source: 'Kaynak kodunu GitHub’da görün',
      docs: 'Belgeleri okuyun'
    },
    license: {
      title: 'Lisans',
      body: [
        'ChessViewer uygulama kodu **{license}** ile lisanslanmıştır. Kısacası kodu kullanabilir, inceleyebilir, değiştirebilir ve paylaşabilirsiniz; ancak değiştirilmiş bir sürüm çalıştırıyorsanız kaynağını aynı lisansla sunmanız gerekir.',
        'Birlikte gelen motorların, yazı tiplerinin, simgelerin ve taş çizimlerinin ayrı koşulları vardır. Bkz. [üçüncü taraf lisansları](/licenses/README.md).'
      ],
      action: 'Lisansı okuyun'
    },
    help: {
      title: 'Yardım etmenin yolları',
      code: '**Kod yazın.** Açık issue’lara göz atın, ilginizi çeken birini seçin ve pull request açın. Katkı kılavuzu projeyi kurmayı ve kod tabanının kurallarını anlatır. İlk katkılara açığız; bunun için etiketlenmiş issue’lar vardır.',
      bugs: '**Hata bildirin.** Açık ve yeniden üretilebilir bir hata bildirimi yapabileceğiniz en yararlı şeylerden biridir. Tarayıcınızı, ne yaptığınızı, ne beklediğinizi ve ne olduğunu yazın. Ekran görüntüsü de yardımcı olur.',
      docs: '**Belgeleri iyileştirin.** Belgelerde belirsiz, eksik veya yanlış bir şey varsa düzeltin. Küçük iyileştirmeler birikir ve sizden sonra gelen herkese yardım eder.',
      share:
        '**Başkalarına anlatın.** ChessViewer size zaman kazandırdıysa bir antrenörle, satranç blogcusuyla veya çalışma kâğıdı hazırlayan bir öğretmenle paylaşın. Küçük açık kaynak araçlar böyle büyür.',
      guide: 'Katkı kılavuzu',
      issues: 'Açık issue’lara göz atın'
    }
  },
  donate: {
    lead: 'Önce en önemlisi: ChessViewer tamamen ücretsizdir ve hep öyle kalacaktır. Sitede reklam, «Premium» abonelik veya ödeme arkasına gizlenmiş özellik yoktur. Bu araç size zaman kazandırdıysa ve projeyi desteklemek isterseniz gerçekten seviniriz. Ama bu asla zorunlu değildir ve beklenmez.',
    why: {
      title: 'Neden bağış alıyoruz?',
      body: [
        'Açık konuşalım: şu anda yalnızca alan adı ücretini cebimizden ödüyoruz, geri kalan her şey ücretsiz planlarda çalışıyor. Proje büyüyüp kullanıcı sayısı arttıkça veritabanımızın ücretsiz kotası dolacak ve ücretli plana geçmemiz gerekecek. Yapacağınız her küçük bağış hem bugünkü alan adı ücretini hem de ileride çıkacak veritabanı ve sunucu giderlerini karşılamaya yardım eder.'
      ]
    },
    crypto: {
      title: 'Kripto ile bağış',
      body: ['Göndermeden önce uygun ağı seçin ve adresi denetleyin.'],
      copy: '{wallet} cüzdan adresini kopyala',
      copyLabel: '{wallet} cüzdan adresini panoya kopyala',
      copied: '{wallet} cüzdan adresi kopyalandı',
      failed: 'Adres kopyalanamadı'
    },
    other: {
      title: 'Ücretsiz destek yolları',
      body: [
        'Yardım etmenin tek yolu para değildir. Kodla katkı, iyi hata bildirimleri, belgeleri iyileştirmek ve aracı başka satranççılara anlatmak gerçekten fark yaratır.'
      ],
      code: 'GitHub’da katkıda bulunun.',
      share: 'ChessViewer’ı satranç diyagramı hazırlayanlarla paylaşın.',
      action: 'Projeyi GitHub’da görün'
    }
  },
  faq: {
    title: 'Sık Sorulan Sorular',
    lead: 'ChessViewer hakkında en sık sorulan soruların yanıtları. Sorunuz burada yoksa [GitHub issues]({issues}) sayfasında sorun veya {email} adresine yazın.',
    items: [
      {
        q: 'ChessViewer tam olarak ne yapar?',
        a: 'Bir satranç konumu kurun, görünümünü seçin ve baskı ya da ekran için dışa aktarın. Klasik konumları Stockfish ile analiz edebilir, peri satranç problemlerini Popeye ile doğrudan tarayıcınızda çözebilirsiniz.'
      },
      {
        q: 'Kullanmak için üye olmam gerekiyor mu?',
        a: 'Hayır. Tüm özellikler hesap olmadan eksiksiz çalışır. Kurduğunuz konumlar, arama geçmişiniz ve stil ayarlarınız kendi cihazınızda (tarayıcınızda) saklanır. Hesap yalnızca aynı verilerin cihazlar arasında, örneğin hem bilgisayarınızda hem telefonunuzda olmasını isterseniz gerekir.'
      },
      {
        q: 'Gerçekten tamamen ücretsiz mi?',
        a: 'Evet, baştan sona. «Deneme sürümü», «Premium özellik» veya ekranı kaplayan reklam yoktur. Her özellik herkes için ücretsizdir. ChessViewer açık kaynaklıdır ve kodun tamamı GitHub’dadır.'
      },
      {
        q: 'Görselleri hangi biçim ve boyutlarda indirebilirim?',
        a: 'PNG, JPEG ve SVG. PNG ve JPEG için fiziksel boyutu santimetre olarak belirleyebilir, kaliteyi matbaa düzeyine, 1200 DPI’ya kadar çıkarabilirsiniz. Diyagramınız ekranda da kâğıtta da net görünür. İndirmek yerine doğrudan panoya da kopyalayabilirsiniz.'
      },
      {
        q: 'Tahtaya nasıl konum eklerim?',
        a: 'İki kolay yol var: taşları paletten tahtaya sürükleyin ya da elinizdeki FEN dizisini ekrandaki kutuya yapıştırın. ChessViewer yapıştırdığınız anda denetler ve geçerliyse konumu gösterir; bir sorun varsa ne olduğunu söyler.'
      },
      {
        q: 'Birkaç farklı konumu birden indirebilir miyim (toplu dışa aktarma)?',
        a: 'Evet! Bunun için Advanced sayfasına gidin. En fazla 10 FEN dizisi yapıştırın, bir stil seçin ve tüm görselleri tek ZIP dosyasında alın. Tüm grubu kitap veya kurs için LaTeX Stüdyosu’na da gönderebilirsiniz.'
      },
      {
        q: 'Hazırladığım görselleri ticari işlerde kullanabilir miyim?',
        a: 'ChessViewer ve tüm özellikleri ücretsizdir. Oluşturduğunuz konum ve notlar sizindir; dışa aktarılan görseller ayrıca kendi koşulları olan taş çizimleri içerir. CC BY 4.0, atıfla ticari kullanıma izin verir. CC BY-NC-SA 4.0 ticari olmayan kullanıma izin verir; ticari kullanım için ayrı izin gerekir. Yayımlamadan önce [taş takımı lisanslarını](/piece/ATTRIBUTION.md) denetleyin.'
      },
      {
        q: 'Çok büyük görsellerde site neden yavaşlıyor?',
        a: '1200 DPI bir görsel, bilgisayarınızın belleğini (RAM) ve işlemcisini çok zorlayan ağır bir hesaplamadır. Sayfa yanıt vermeyi sürdürsün diye dışa aktarma adımlar arasında duraklar; onu duraklatabilir veya iptal edebilirsiniz, ancak büyük görseller yine de biraz zaman alır. Tarayıcınız zorlanıyorsa kaliteyi veya tahta boyutunu bir kademe düşürün.'
      },
      {
        q: 'Hangi tarayıcılar destekleniyor?',
        a: 'Chrome, Edge, Firefox ve Safari’nin güncel sürümleri desteklenir. Safari ve telefonlar görsel tuvalinin boyutunu sınırlar; bu yüzden çok büyük dışa aktarmalar orada sığacak şekilde küçültülür. Ağır baskı işleri için masaüstünde Chrome, Edge veya Firefox en geniş payı sağlar.'
      },
      {
        q: 'ChessViewer’ı bilgisayarıma veya telefonuma uygulama olarak kurabilir miyim?',
        a: 'Varsa tarayıcınızın «Ana ekrana ekle» veya «Sayfayı uygulama olarak yükle» seçeneğini kullanın. Siteyi yüklemek için internet gerekir; diyagramlar tarayıcınızda yerel olarak düzenlenir.'
      },
      {
        q: 'FEN dizisi nedir?',
        a: 'FEN (Forsyth-Edwards Notation), herhangi bir satranç konumunu bilgisayarların ve programların anlayabildiği tek bir kısa satıra sığdıran standart biçimdir. Her taşın yerini, hamle sırasını ve birkaç küçük ayrıntıyı daha kaydeder. Bir konum şöyle görünür: `rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1`. Tüm satranç siteleri ve veritabanları FEN biçimini destekler.'
      }
    ]
  },
  privacy: {
    lead: 'ChessViewer basit ve saydam bir fikre dayanır: kişisel bilgileriniz ve burada ne yaptığınız bizi hiç ilgilendirmez. Her şey tarayıcınızda gerçekleşir. Sitede reklam, izleme çerezi veya reklam pikseli yoktur. Hesabınız yoksa kurduğunuz konumlar cihazınızda kalır; tek istisna, kendi başlattığınız veritabanı aramasıdır.',
    cards: [
      {
        title: 'Cihazınızda ne kalır (yerel)?',
        body: [
          'Kurduğunuz konumlar, hamle ağaçlarınız, favoriler, tahta renkleri ve stil ayarları tarayıcınızın yerel deposunda saklanır. FEN geçmişiniz ve kayıtlı motor sonuçları tarayıcınızın IndexedDB’sindedir. Düzenleme, dışa aktarma ve bilgisayar analizi kendi cihazınızda çalışır; hiçbir görsel, konum veya sonuç işlenmek ya da analiz edilmek üzere dış bir sunucuya gönderilmez.',
          'Kısacası hesap açmadığınız ve veritabanı araması düğmesine basmadığınız sürece konumlarınız, ayarlarınız ve sonuçlarınız tarayıcınızdan çıkmaz. Bize ulaşan tek şey, aşağıda anlatılan anonim ziyaret sayısıdır.'
        ]
      },
      {
        title: 'İzleme çerezi yok, reklam yok',
        body: [
          'Reklam çerezi ve arka planda çalışan izleme pikseli yoktur. ChessViewer’ın tarayıcınızda kullandığı tek depolama işlevseldir: her dönüşünüzde sıfırdan başlamayın diye geçmişinizi hatırlar.',
          'Sitenin gerçekten kullanılıp kullanılmadığını bilmek için ziyaretleri Cloudflare Web Analytics ile sayarız. Çerez koymaz, tarayıcı deponuzu kullanmaz ve parmak izinizi çıkarmaz. Bize yalnızca bir sayfanın kaç ziyaret aldığı ve bunların hangi ülkelerden geldiği gibi toplamları gösterir. Kurduğunuz konumları ve dışa aktardıklarınızı asla görmez: paylaşılan bağlantılar konumu adreste # işaretinden sonra tutar ve tarayıcınız bu bölümü hiçbir sunucuya göndermez.',
          'Ayrıca kendi anonim günlük sayacımız var. Site açıldığında tarayıcınız tek bir boş istek gönderir. Sunucumuz ağ adresinizi her gün değişen rastgele bir anahtarla geri döndürülemeyen bir koda çevirir; bunun tek amacı sizi iki kez saymamaktır. Sayaç adresin kendisini asla saklamaz. UTC gece yarısından kısa süre sonra kodlar ve o günün anahtarı silinir, geriye yalnızca üç değer kalır: tarih, ziyaretçi sayısı ve ziyaret sayısı. Kimse bir günden ertesi güne tanınamaz.'
        ]
      },
      {
        title: 'İsteğe bağlı hesaplar ve bulut eşitleme',
        body: [
          'Yineleyelim: projeyi kullanmak için hesap gerekmez. Hesap açmak yalnızca ayarlarınızın ve geçmişinizin cihazlar arasında, örneğin telefonunuzdan bilgisayarınıza eşitlenmesini isterseniz anlamlıdır. Hesapların var olmasının tek nedeni budur.',
          'Oturum açtığınızda verileriniz Supabase üzerinden bulutla eşitlenir. Her tablo satır düzeyinde güvenlikle korunur; başka kullanıcılar verilerinizi okuyamaz veya değiştiremez. Barındırılan her hizmette olduğu gibi veritabanının kendisini Supabase çalıştırır, proje yönetir.',
          'Unutmayın, asıl kopya her zaman tarayıcınızdakidir. Bulut yalnızca bunun üzerine eklenen bir kolaylıktır. Sayfa açıkken bağlantınız kesilirse yerel verileriniz bozulmadan kalır ve sonra yeniden eşitlenir.'
        ]
      },
      {
        title: 'Hesabınız nasıl korunur?',
        body: [
          'Oturum açma ve veri saklama doğrudan Supabase üzerinden yürür. Ek koruma için hesabınızda iki adımlı doğrulamayı (2FA) açabilirsiniz; bunu önemle öneririz.'
        ]
      },
      {
        title: 'Dış veritabanı aramaları',
        body: [
          'Tahtanın altındaki **Ara** düğmesine basarsanız o klasik konumun FEN’i ChessViewer’ın arama hizmetine gönderilir; hizmet sizin adınıza Lichess ve ChessDB’ye sorar. Geçmişiniz ve hesap bilgileriniz asla eklenmez, peri konumları asla gönderilmez. Site arka planda kendiliğinden arama yapmaz.',
          'Botları uzak tutmak için aramadan önce Cloudflare Turnstile denetimi istenebilir. Hizmet, bu denetimi 24 saat hatırlamak ve istek sayısını sınırlamak için IP adresinizi yalnızca tek yönlü bir özet (hash) olarak, tarayıcınızın user agent bilgisiyle birlikte saklar; kullanılmayan kayıtlar 180 gün sonra silinir. Arama ayrıca tarayıcınıza rastgele bir kimlik kaydeder. Bu kimlik yalnızca istek sayısını sınırlamak içindir; hizmet onun tek yönlü özetini son aramanızdan sonra yaklaşık iki gün saklar. Arama sonuçları tahta konumuna göre, sizinle hiçbir bağlantı kurulmadan 7 gün önbellekte tutulur. PDB ve YACPDB’deki **Aç** yalnızca onların sitesini yeni sekmede açar.'
        ]
      },
      {
        title: 'Veri sizin, karar sizin',
        body: [
          'Yerel verilerinizin yedeğini Ayarlar’daki **Veri yönetimi** bölümünden indirebilir, istediğiniz zaman geri yükleyebilir veya tek tıkla tamamen silebilirsiniz. Kayıtlı motor sonuçları önbellektir: verilerinizle birlikte silinir ama yedeğe girmez. Hesabınızı ve tüm bulut verilerinizi kalıcı olarak silmek için Ayarlar’da **Hesabı sil** seçeneğini kullanın veya {email} adresine yazın, sizin için silelim.'
        ]
      }
    ]
  },
  thanks: {
    body: [
      'ChessViewer açık kaynakla kurulmuştur ve karşılığında açık kaynağa destek olmaya çalışır. Aşağıdaki projeler, araçlar ve topluluklar olmasaydı var olmazdı. Onları geliştiren ve yaşatan herkese teşekkürler.',
      'Arayüz, {typescript} ile yazılmış bir {preact} uygulamasıdır; {vite} ile derlenir, {sass} ile biçimlendirilir. Sayfalar arası gezinme kendi küçük yönlendiricimizle çalışır, sayfa geçişleri ise düz CSS ile elle yazılmıştır. Tahtada taşı alıp istediğiniz yere bırakmak, {pointerEvents} üzerine kurduğumuz kendi sürükle-bırak sistemimizle çalışır.',
      'Uzun listeler (FEN geçmişiniz gibi) tarayıcıyı dondurmadan akıcı kaysın diye {intersectionObserver} üzerine kurulu kendi sistemimizi kullanırız. Sitedeki simgeler {lucide} projesindendir, iki adımlı doğrulamanın (2FA) QR kodlarını kendi kodumuz çizer. Hesaplar, oturum açma ve bulut eşitleme {supabase} üzerindedir.',
      'Herkese açık sayfalar {puppeteer} ile önceden oluşturulur ve {cloudflare} üzerinden sunulur; ZIP dosyalarını tarayıcınızda kendi kodumuz hazırlar, kendi sunucusunda barındırmak isteyenler için {docker} ve {nginx} durur. Konum veritabanı araması, {lichess} ve {chessdb} tarafından yayımlanan açık satranç verileri ile {pdb} ve {yacpdb} problem koleksiyonları olmadan mümkün olmazdı.',
      'Bilgisayar analizi {stockfish}, {stockfishJs}, {popeye} yazarları ve {emscripten} sayesinde mümkündür. Taş çizimleri {lichessPieces} koleksiyonundan ve onun sanatçılarından gelir. Arayüz {inter} yazı tipini, hamle gösterimi ise Google’ın Noto Sans yazı tipi ile {pgn4web} satranç taşlarından yapılmış Lichess figür yazı tipini kullanır. Künyeler, lisanslar ve kaynak bağlantıları [üçüncü taraf bildirimlerinde](/licenses/README.md) ve [taş takımı atıflarında](/piece/ATTRIBUTION.md) listelenir.',
      '{repository} projesinin şekillenmesine yardım eden açık kaynak katkıcılarına, özellikle {vektorhub}, {yu102118} ve {iccccccccccccc} kullanıcılarına özel teşekkürler. Emekleri kod tabanını ve topluluğu doğrudan iyileştirdi.',
      'Son olarak hata bildiren, öneride bulunan, kod katkısı veren ve ChessViewer’ı kullanan herkese teşekkürler. Proje, çevresindeki topluluk sayesinde daha iyi.'
    ]
  },
  changelog: {
    lead: 'ChessViewer’daki tüm önemli değişiklikler doğrudan [CHANGELOG.md]({changelog}) dosyasından alınır ve aylara göre gruplanır. Şu ana kadar {count} değişiklik var. Sürüm etiketi yoktur; tamamlanan her ay bir sürümdür. Tüm [commit’lere GitHub’da]({commits}) göz atın.',
    features: 'Yenilikler',
    fixes: 'Hata düzeltmeleri',
    performance: 'Performans',
    reverts: 'Geri almalar',
    closes: 'kapatır:',
    years: 'Değişiklik yılları',
    newer: 'Daha yeni',
    older: 'Daha eski'
  }
};
