import type { Handbook } from '@/views/docs/handbook';

import {
  EN_PASSANT_POSITION,
  FAIRY_POSITION,
  POPEYE_INPUT,
  START_POSITION
} from './examples';

export const handbook: Handbook = {
  page: {
    title: 'ChessViewer el kitabı',
    content: 'Belgeler',
    chapters: 'El kitabı bölümleri',
    sequence: 'Sayfa sırası',
    previous: 'Önceki bölüm',
    next: 'Sonraki bölüm',
    readGuide: 'Düzenleyici kılavuzunu oku',
    openEditor: 'Düzenleyiciyi aç',
    groups: {
      start: 'Buradan başlayın',
      compose: 'Oluştur ve yayımla',
      manage: 'Çalışmalarınızı yönetin',
      reference: 'Başvuru'
    },
    search: {
      region: 'El kitabında arama',
      field: 'Belgelerde ara',
      hint: 'El kitabında ara…',
      clear: 'Aramayı temizle',
      none: 'Sonuç yok. “rok”, “ikiz” veya “DPI” gibi bir özellik adı deneyin.',
      matches: 'Eşleşen konular: {count}'
    }
  },
  overview: {
    title: 'Genel bakış',
    intro:
      'ChessViewer satranç konumlarını yayın kalitesinde diyagramlara dönüştürür. Klasik satrancı, fantezi satranç kompozisyonlarını, kitap ve bültenler için LaTeX çıktısını kapsar. Yazılım kurmadan ve hesap açmadan diyagram düzenleyebilir, analiz edebilir ve dışa aktarabilirsiniz.',
    topics: {
      'first-diagram': {
        title: 'İlk diyagramınız',
        body: [
          {
            steps: [
              '[Standart](/) sayfasını açın. **FEN notasyonu** alanına bir konum yapıştırın veya bir taş seçip kareye yerleştirin. Elinizde yalnızca diyagram görüntüsü varsa konumu paletle yeniden kurun.',
              'Hamle sırasını ve özel hamle haklarını **Konum ayrıntıları** ile ayarlayın. Gerekirse görünümü çevirin; çalışırken kareleri işaretlemek veya ok çizmek için Tahta araçlarını kullanın.',
              'Konum bağlantısı için **Paylaş**, hızlı bir PNG için **Kopyala**, baskı boyutu, tahta stili ve dosya biçimleri için **İndir / Dışa aktar** düğmesini seçin.',
              'Konumu Geçmiş’te yıldızlamak için **Kaydet**, toplu listeye eklemek için **Ekle** düğmesine basın. Künye ve çözüm içeren bir yayın için LaTeX projesi başlatın.'
            ]
          }
        ]
      },
      workspaces: {
        title: 'Çalışma alanları',
        body: [
          {
            head: ['Sayfa', 'Ne oluşturursunuz', 'Ne elde edersiniz'],
            rows: [
              [
                '[Standart](/)',
                'FEN’den veya elle kurulan klasik konumlar',
                'PNG, JPEG, SVG, paylaşım bağlantısı'
              ],
              [
                '[Fantezi satranç stüdyosu](/fairy-chess)',
                'Nötr ve döndürülmüş semboller, 162 adlandırılmış taş, tüm Popeye koşul ve seçenekleri, Popeye ile çözüm',
                'Açıklamalı PNG, JPEG, SVG, Popeye .inp, Olive .olv'
              ],
              [
                '[LaTeX](/latex)',
                'Künye, koşul ve çözümlerle 100’e kadar diyagram',
                'skak, chessboard veya diagram için .tex'
              ],
              [
                '[Satranç diyagramını dışa aktar](/export)',
                'Özel stilli, baskıya hazır tek bir satranç diyagramı',
                'PNG, JPEG, SVG'
              ],
              [
                '[Toplu FEN dışa aktarma](/advanced-fen)',
                'Ortak veya ayrı stillerle 10’a kadar konum',
                'Görüntülerin ZIP dosyası, LaTeX’e aktarma'
              ]
            ]
          }
        ]
      },
      'choose-a-workflow': {
        title: 'Doğru çıktıyı seçin',
        body: [
          {
            bullets: [
              '**Bir hamleyi incelemek:** [Bilgisayar analizi](/docs/engines) panelini açın ve Stockfish hamle ağacını PGN olarak kaydedin.',
              '**Kompozisyonu çözücüye göndermek:** özgün Popeye kurallarını ve künyeyi korumak için **Kaydet** düğmesinde Popeye `.inp` veya Olive `.olv` biçimini seçin.',
              '**Diyagram veya çalışma kâğıdı basmak:** dosya için görüntü dışa aktarmayı, alt yazılı ve düzenlenebilir belge için LaTeX Stüdyosu’nu kullanın.',
              '**Çalışmanızı başka tarayıcıya taşımak:** Geçmiş veya Ayarlar JSON yedeğini dışa aktarın ve her LaTeX projesini ayrıca kaydedin.'
            ]
          }
        ]
      },
      'how-your-work-is-stored': {
        title: 'Çalışmalarınız nasıl saklanır',
        body: [
          'Düzenleyicideki çalışmalar, tercihler ve etkin projeler bu tarayıcıda saklanır. Geçmiş, önbellekteki analizler ve LaTeX proje kitaplığı da tarayıcı depolamasını kullanır. Tarayıcı profilinin değişmesi, gizli oturum, kota hatası veya tarayıcı verilerinin sıfırlanması yerel çalışmaları erişilemez kılabilir. Saklamanız gereken işlerin ayrı yedeklerini alın.',
          '**İsteğe bağlı hesap** geçmişi ve desteklenen tercihleri eşitler. Motor analizi ve görüntü oluşturma bu cihazda çalışır. Veritabanı araması klasik bir konumu seçilen hizmete yalnızca siz istediğinizde gönderir. Paylaşılan bağlantı, alıcının içindeki konumu görmesini sağlar. Nelerin aktarıldığı için [Hesap ve eşitleme](/docs/settings) bölümüne bakın.'
        ]
      },
      'supported-browsers': {
        title: 'Desteklenen tarayıcılar',
        body: [
          'ChessViewer güncel masaüstü ve mobil tarayıcılar için tasarlanmıştır. Bazı özellikler tarayıcıya bağlıdır: klasör seçimi, pano izinleri ve çok iş parçacıklı Stockfish farklılık gösterebilir. Sürüklemeye alternatifler için [Klavye ve dokunma](/docs/shortcuts) bölümüne bakın.'
        ]
      },
      'limits-to-know': {
        title: 'Bilinmesi gereken sınırlar',
        body: [
          'Düzenleyicilerde taşları serbestçe yerleştirebilirsiniz. Stockfish ve Popeye ayarladığınız süre ve bellek içinde arar; durdurulan veya sınırlanan arama eksik olarak işaretlenir. Adlandırılmış bir taşa bağlı olmayan döndürülmüş sembolün hamle kuralı yoktur, bu yüzden Popeye onunla çözüm yapamaz.'
        ]
      }
    }
  },
  editor: {
    title: 'Standart editör',
    intro:
      '[Standart](/) sayfası her satranç konumunu diyagrama dönüştürür. Konumu kurun, tahtanın görünümünü seçin, sonra kopyalayın, paylaşın veya dışa aktarın.',
    topics: {
      'set-up-a-position': {
        title: 'Konum kurma',
        body: [
          {
            steps: [
              '**FEN yapıştırın**: FEN alanına ekleyin. FEN geçerli olur olmaz tahta güncellenir; değilse hata neyin yanlış olduğunu açıklar.',
              '**Taşları sürükleyin**: Beyaz ve Siyah paletlerinden tahtaya taşıyın veya önce palet taşına, sonra kareye tıklayın. Taş kaldırmak için Tahta araçlarındaki **Sil** aracını kullanın.',
              '**Klavyeyi kullanın**: tahtaya odaklanın, ok tuşlarıyla gezinin, taşı alıp koymak için [[Enter]] veya [[Space]], kaldırmak için [[Delete]] tuşuna basın.'
            ]
          }
        ]
      },
      'fen-toolbar': {
        title: 'FEN araç çubuğu',
        body: [
          {
            bullets: [
              '**Yapıştır** panonuzdaki FEN’i okur.',
              '**Ekle** konumu [Gelişmiş](/advanced-fen) sayfasındaki toplu listeye ekler ve yeşile döner. Konumu geri çıkarmak için yeniden basın.',
              '**Kaydet** konumu favorilerinize kaydeder.',
              '**Sıfırla** başlangıç konumunu yükler, **Temizle** tahtayı boşaltır.'
            ]
          }
        ]
      },
      'board-actions': {
        title: 'Tahta işlemleri',
        body: [
          {
            bullets: [
              '**Geri al** ve **Yinele** değişiklikleriniz arasında gezinir: [[Ctrl]] + [[Z]] ve [[Ctrl]] + [[Y]].',
              '**Çevir** tahtayı Siyah altta olacak şekilde döndürür: [[F]].',
              '**Konum ayrıntıları** hamle sırasını, rok haklarını ve geçerken alma karesini ayarlar. Geri al önceki ayarları geri getirir.',
              '**Kopyala** tahtanın PNG görüntüsünü panoya koyar.',
              '**Paylaş** bağlantıyı ve konumun yazımını gösterir. Alıcı konumu uygun düzenleyicide açar; tahta stili, çizimler, geçmiş ve motor durumu aktarılmaz.',
              '**İndir** tüm biçim ve boyut seçeneklerinin bulunduğu dışa aktarma sayfasını açar.',
              'Düzenleyicide koordinatlar ve çerçeve her zaman görünür. Dışa aktarılan diyagramı değiştirmek için dışa aktarma sayfasındaki **Koordinatları göster** ve **Tahta çerçevesi** seçeneklerini kullanın.'
            ]
          }
        ]
      },
      'board-annotations': {
        title: 'Vurgular, oklar ve taş sayacı',
        body: [
          {
            bullets: [
              '**Sil** seçtiğiniz karedeki taşı kaldırır. **Vurgula** kareyi vurgular veya vurguyu kaldırır. **Ok** modunda baştan sona sürükleyin veya iki kareyi sırayla seçin. Oku silmek için aynı kareleri yeniden seçin. Araç değiştirmeden sağ tuşla sürükleyerek de ok çizebilirsiniz.',
              '**İşaretleri temizle** tüm vurguları ve okları siler. Konum metni, paylaşım bağlantısı ve **Resmi kopyala** bu işaretleri taşımaz. Dışa aktarma sayfası taşır: PNG, JPEG ve SVG’de basmak için **Oklar ve vurgular** seçeneğini işaretli tutun. LaTeX için LaTeX Stüdyosu’ndaki “Açıklamalı tahta” düzenini kullanın.',
              'Tahta araçlarındaki sayaç Beyaz + Siyah, varsa ardından Nötr taşları gösterir. Diyagramı problemin basılı taş sayısıyla karşılaştırırken işe yarar.'
            ]
          }
        ]
      },
      'position-actions': {
        title: 'Aynalama, döndürme, kaydırma ve renkleri ters çevirme',
        body: [
          {
            head: ['Araç', 'Konuma etkisi'],
            rows: [
              [
                'Aynala',
                'Sol–sağ, yukarı–aşağı veya köşegenlerden birine göre (a8–h1 ya da a1–h8) yansıtır.'
              ],
              [
                'Döndür',
                'Taşları tahtada 90° sola, 180° veya 90° sağa döndürür.'
              ],
              [
                'Kaydır',
                'Konumu Beyaz’ın bakışından sekiz yönden birine bir kare kaydırır. Bir taş veya işaret tahtadan çıkacaksa o yön kapalıdır.'
              ],
              [
                'Renkler → Yerinde değiştir',
                'Beyaz ve Siyah’ı bulundukları karelerde değiştirir; nötr taşlar rengini korur.'
              ],
              [
                'Renkler → Renkleri ters çevir',
                'Yatayları yansıtıp renkleri değiştirir; a1’deki beyaz taş a8’de siyah olur. Hamle sırası değişir.'
              ],
              [
                'Çevir',
                'Altta hangi tarafı gördüğünüzü değiştirir. Konum ve kare adları aynı kalır.'
              ]
            ]
          },
          'Konum dönüşümleri geri alınabilen düzenlemelerdir. Rok ve geçerken alma haklarını siler; dönüştürülen tahtayı analiz etmeden önce **Konum ayrıntıları** penceresini kontrol edin. Kompozisyonda karelere başvuran koşul parametreleri veya ikizler varsa her dönüşümden sonra metni gözden geçirin.'
        ]
      },
      'free-editing-and-legal-moves': {
        title: 'Serbest düzenleme ve kurallı hamleler',
        body: [
          'Tahta varsayılan olarak diyagram kurmak içindir; oyunda kurallı olmayacak ara konumlar da kurulabilir. Sırasıyla oynanan kurallı klasik hamleler hamle olarak kaydedilir. Serbest modda sıra dışı veya kural dışı düzenlemeler hamle harcamadan diyagramı değiştirir.',
          '**Satranç kurallarını uygula** Standart düzenleyiciyi kurallı hamlelerle sınırlar ve seçilen taşın gidebileceği kareleri gösterir. Aynı seçenek düzenleyicide tahtanın yanında, Bilgisayar analizi açıkken de **Motor ayarları** içindedir. Serbest düzenleme için kapatın. Popeye’daki davranışı için [Popeye devamları](/docs/engines) bölümüne bakın.'
        ]
      },
      'keyboard-editing': {
        title: 'Klavyeyle düzenleme',
        body: [
          {
            bullets: [
              '[[1]]–[[6]]: Şah, Vezir, Kale, Fil, At, Piyon. Seçili renk korunur.',
              'Fantezi: [[7]] daire, [[8]] çarpı, [[9]] kare, [[0]] üçgen.',
              '[[C]] Beyaz/Siyah (Fantezi’de Nötr de) arasında geçer. [[Shift]] + [[C]] ters yönde geçer.',
              'Fantezi sembolleri: [[R]] saat yönünde, [[Shift]] + [[R]] ters yönde döndürür. Adlandırılmış taşlar renk değişince kimliğini korur.',
              'Seçim tahtaya odaklanır. Yerleştirmek için ok tuşları ve [[Enter]], kaldırmak için [[Delete]], iptal için [[Escape]] kullanın. Kısayollar metin alanlarına ve açık menülere karışmaz.'
            ]
          }
        ]
      },
      'open-a-position-from-a-link': {
        title: 'Bağlantıdan konum açma',
        body: [
          '`#position=` ifadesinden sonra URL kodlu bir FEN ekleyin; düzenleyici onu doğrudan açar, örneğin `chessvision.org/#position=…`. Paylaşım ve Geçmiş bu biçimi kullanır. Tarayıcılar bu bölümü HTTP isteğine koymaz. Tam URL’yi verdiğiniz herkes kodlanmış konumu okuyabilir.'
        ]
      },
      'embed-a-board': {
        title: 'Tahtayı bir siteye ekleme',
        body: [
          '[Standart](/) düzenleyicide veya [Fantezi satranç stüdyosunda](/fairy-chess) **Paylaş** düğmesine basın ve **Siteye ekle** bölümünde 320, 480 veya 640 px seçin. **Kodu kopyala** size bir blog veya ders sayfasının HTML’ine yapıştıracağınız `<iframe>` kodunu verir.',
          'Tahta, kodu kopyaladığınız andaki konumu, yönü, kare renklerini ve taş setini korur. Sonradan değiştirmek için yeni kod kopyalayın. Okuyucular taşları oynatamaz; tıklayınca konum düzenleyicide açılır.',
          'Adres elle de yazılabilir: `chessvision.org/embed?fen=…`, Popeye problemi için `?popeye=…`. İsteğe bağlı bölümler: `orientation` (`white` veya `black`), `light` ve `dark` (`#` olmadan altı onaltılık rakam) ve `pieces` (örneğin `cburnett` taş seti). Yanlış bir değer, tahta yerine bir açıklama gösterir. Problemin istenen sonucu ve koşulları tahtada görünmez; düzenleyicide onunla birlikte açılır.',
          'Eklenen sayfa okuyucunun hesabını, geçmişini veya ayarlarını okumaz.'
        ]
      },
      'database-search': {
        title: 'Veritabanı araması',
        body: [
          'Tahtanın altındaki **Ara** konumu Lichess veya ChessDB’de arar. Sonuç yeni sekmede açılabilir. PDB ve YACPDB için **Aç** elle arama yapmanız için siteyi açar; gerekiyorsa orada giriş yapın. Otomatik aramalar FEN’i yalnızca siz isteyince gönderir ve Cloudflare Turnstile denetimi isteyebilir. Fantezi konum bu panelden gönderilemez.'
        ]
      }
    }
  },
  engines: {
    title: 'Bilgisayar analizi',
    intro:
      'Analizi tahtanın yanındaki bilgisayar simgesiyle açın. Motorlar tarayıcınızda çalışır; konumlar bir analiz sunucusuna gönderilmez. Aramayı paneldeki anahtarla duraklatın veya sürdürün. Sonuçlar cihazınıza kaydedilir, sayfa yenilense veya sekme kapansa da kalır.',
    topics: {
      'standard-chess-stockfish': {
        title: 'Klasik satranç · Stockfish',
        body: [
          {
            bullets: [
              '**Motor ayarları** içinde Stockfish 18 veya 19 Lite seçin. Değerlendirme Beyaz’ın bakışından gösterilir. Sonuçlar geldikçe derinlik ve aday varyantlar görünür.',
              'Arama süresini, belleği, iş parçacıklarını ve varyant sayısını ayarlayın. İş parçacıkları “cross-origin isolated” bir sayfa gerektirir; yoksa tek iş parçacıklı sürüm kullanılır.',
              'Konumu önizlemek için imleci hamlenin üzerine getirin. Tahtada oynamak için hamleyi seçin. Hedef simgesi Stockfish’ten rakibin tehdidini incelemesini ister. Aday varyantlar açılıp sonraki hamleleri görülebilir.'
            ]
          }
        ]
      },
      'fairy-chess-popeye': {
        title: 'Fantezi satranç · Popeye',
        body: [
          {
            bullets: [
              '[Fantezi satranç stüdyosu](/fairy-chess), **Problem** sekmesindeki koşulu, koşulları ve seçenekleri Popeye 4.103 ile çözer. Sonuç bir çözüm sayısıdır, Stockfish değerlendirmesi değildir.',
              'Arama süresini, belleği, görünen çözüm sayısını (1–5), tehditleri ve savunma varyantlarını ayarlayın. Kalan çözümlere listenin altındaki oklarla geçin. Hamlelerini incelemek için çözümü açın; küçük tahtada önizlemek için imleci üzerine getirin, ana tahtada göstermek için hamleyi seçin.',
              'Adlandırılmış fantezi taşlar ve koşullar Popeye yazımını ve kurallarını kullanır. Adsız bir sembolü yalnızca döndürmek onun hareketini tanımlamaz. Süresi sınırlı arama çözümlerin yalnızca bir kısmını bildirebilir.'
            ]
          }
        ]
      },
      'settings-reference': {
        title: 'Motor ayarları ve varsayılanlar',
        body: [
          {
            head: ['Ayar', 'Stockfish', 'Popeye'],
            rows: [
              [
                'Arama süresi',
                '5 saniyeden 10 dakikaya; varsayılan 10 saniye.',
                'Aynı seçenekler; varsayılan 30 saniye.'
              ],
              [
                'Bellek',
                '16, 32, 64, 128 veya 256 MB karma tablosu; varsayılan cihaza göre belirlenir.',
                '16, 32, 64 veya 128 MB; varsayılan 32 MB.'
              ],
              [
                'Sonuçlar',
                '1–3 aday varyant; varsayılan 3.',
                'Her ikizin tüm çözümleri, sayı sınırı olmadan. Tehditler ve savunma varyantları varsayılan olarak açıktır.'
              ],
              [
                'İş parçacıkları',
                'Yalıtılmış sayfada en fazla sekiz veya cihazın çekirdek sayısı kadar; aksi halde tek iş parçacığı.',
                'İş parçacığı ayarı yok.'
              ],
              [
                'Model',
                'Varsayılan 18 Lite; 19 Lite de kullanılabilir.',
                'Popeye 4.103.'
              ]
            ]
          },
          'Konum üzerinde çalışırken kısa süre veya az varyant seçin. Daha eksiksiz arama için süreyi artırın; ek süre sınırlı bir sonucu eksiksizlik kanıtına dönüştürmez.'
        ]
      },
      'search-lifecycle': {
        title: 'Analizi duraklatma, yeniden açma ve kullanma',
        body: [
          {
            bullets: [
              'İlk kullanımda motor aramadan önce indirilir. Anahtar veya paneli kapatmak hesaplamayı durdurur ve son sonuçları saklar. Yeniden açtığınızda yarım kalan analiz, önceki sonuç görünürken sürer.',
              'Sonuçlar onları üreten konuma ve ayarlara aittir. Birini değiştirmek yeni arama başlatabilir. Tamamlanmış bir isteğe dönünce sonuç yeniden kullanılabilir; farklı bir konum asla önceki konumun değerlendirmesini almaz.',
              'Bu cihazda motor başına 80’e kadar konum saklanır. Hamle ağacı her düzenleyici için ayrı kaydedilir ve FEN geçmişinden ayrıdır. En fazla 1000 konum tutar, sonra önce en eski yan varyantları siler. Önbellekteki değerlendirmeleri [Ayarlar → Veri yönetimi](/settings?tab=data) altında temizleyin.'
            ]
          }
        ]
      },
      'move-tree': {
        title: 'Hamle ağacı, dallar ve açıklamalar',
        body: [
          {
            bullets: [
              'Motor hamlesine tıklamak yalnızca seçilen yarım hamleye kadar olan devamı ekler. İmleçle önizleme tahtayı değiştirmez. Panel açıkken ağaçta gezinmek için ilk, önceki, sonraki ve son düğmelerini kullanın. Sonraki ilk dalı, Son ana varyantı izler.',
              'Ağaçtaki hamleye sağ tıklayın veya [[Shift]] + [[F10]] kullanın. Önceki konumdan başka bir varyant başlatın, dalı öne alın veya `!`, `?`, `!!`, `??`, `!?` ya da `?!` ekleyin veya silin.',
              'Hamleyi devamlarıyla birlikte, sonraki hamleleri veya önceki hamleleri silin. Sonuncusu o konumu yeni kök yapar ve devamlarını korur. **Son değişikliği geri yükle** siz başka hamle oynayana kadar son ağaç düzenlemesini geri alır.',
              'Serbest yerleştirme, kaldırma ve dönüşümler konum düzenlemesidir ve numaralı hamlelerden ayrı gösterilir. Ağaca yalnızca oynanan motor devamları girer; aday varyantlar ağacı değiştirmeden güncellenebilir.'
            ]
          }
        ]
      },
      'fairy-continuations': {
        title: 'Popeye devamları ve çözücü sınırları',
        body: [
          'Kurallı fantezi oyunda hamle seçenekleri Popeye’ın kaydettiği çözüm hamlelerinden gelir; almalar, yeniden doğuşlar ve diğer çok aşamalı etkiler dahildir. Birden çok hamlenin başlangıç ve bitiş karesi aynıysa istediğiniz devamı hamle penceresinden seçin. Diyagramı serbestçe kurmak için kuralları kapalı tutun.',
          'İkizlerin ayrı etiketleri vardır. Süre sınırı veya yarıda kalan arama bazı çözümlerin bulunmamasına yol açabilir. Arama 16.384 kayıtlı konumdan veya 512 KB çözücü çıktısından sonra da durur ve bulunan çözümler kalır; gerisini görmek için koşulu daraltın.'
        ]
      },
      'variations-and-download': {
        title: 'Varyantlar ve indirme',
        body: [
          {
            bullets: [
              'Hamleye sağ tıklayıp **Yeni varyant satırı** seçin. Tahta o hamleden önceki konuma döner ve geçmişte boş bir satır belirir. Doldurmak için hamle oynayın veya kapat düğmesiyle iptal edin.',
              'İndirme simgesi analizinizi kaydeder. Stockfish; varyantlar, açıklamalar ve geçerli konumun motor varyantlarıyla başka satranç programlarının açabildiği bir PGN üretir. Popeye konumu, koşulu ve kayıtlı çözücü çıktısını içeren bir metin dosyası üretir.'
            ]
          }
        ]
      },
      'engine-licenses-and-source': {
        title: 'Motor lisansları ve kaynak kodu',
        body: [
          'Motorların kendi lisansları ve kaynak kodları vardır. [Stockfish bildirimini](/licenses/stockfish/NOTICE.txt), [Popeye bildirimini](/licenses/popeye/NOTICE.txt) ve [üçüncü taraf lisanslarını](/licenses/README.md) okuyun. Popeye koşulları bütün olarak dağıtımı gerektirir; bu yüzden eksiksiz kaynak arşivi bildirimiyle birlikte sunulur.'
        ]
      }
    }
  },
  'fairy-chess': {
    title: 'Fantezi satranç stüdyosu',
    intro:
      '[Fantezi satranç stüdyosu](/fairy-chess) nötr ve döndürülmüş taşlar, Popeye kataloğundan 162 adlandırılmış taş, koşullar ve seçeneklerle kompozisyon diyagramları kurar ve Popeye 4.103 ile çözer. **Diyagram** sekmesi standart düzenleyicinin tahtasını, araçlarını ve dışa aktarmasını paylaşır; **Problem** sekmesinde koşul, kurallar, seçenekler ve künye bulunur.',
    topics: {
      'symbols-tab': {
        title: 'Semboller sekmesi',
        body: [
          {
            bullets: [
              'İlk sayfada **Beyaz ve Siyah** sıraları, ikincisinde **nötr** taşlar ve **işaretler** vardır. Alttaki noktaları, panelde ok tuşlarını veya telefonda sola/sağa kaydırmayı kullanın. Her renk sırasında altı klasik şekil bulunur. Nötr taş iki tarafa da aittir ve yarı beyaz, yarı siyah çizilir.',
              '**Döndürme anahtarı** (0°, 90°, 180°, 270°) paletteki tüm sembolleri döndürür. Geleneğe göre ters vezir Grasshopper, ters at Nightrider’dır; diğer anlamlar koşulda veya açıklamada belirtilmelidir.',
              '**İşaretler** kareleri daire, çarpı, kare, üçgen, yıldız veya dama ile işaretler. Sembol sayfası düğmelerinin yanında beyaz, siyah veya nötr seçin.',
              'Sembolü tahtaya sürükleyin veya önce ona, sonra kareye tıklayın.'
            ]
          }
        ]
      },
      'named-pieces-tab': {
        title: 'Adlandırılmış taşlar sekmesi',
        body: [
          {
            bullets: [
              'Katalogda İngilizce Popeye kılavuzundaki 162 taş vardır; altı klasik taş da dahildir. Harfli diskler halinde, iki sıralı sayfalarda gösterilir. Sayfalar arasında noktalar, oklar veya kaydırmayla geçin.',
              '**Beyaz / Siyah / Nötr** anahtarı yerleştirdiğiniz taşların rengini belirler.',
              'Aile filtresi kataloğu sıçrayanlar, süvariler, atlayanlar ve diğer gruplara daraltır. Gruplar gözatma için ChessViewer’ın kendi sınıflamasıdır.',
              '**Ara** taşın adına veya Popeye koduna göre bulur; örneğin Grasshopper için `G`, Nightrider için `N`.',
              '**Nitelikler** Royal, Chameleon, Kamikaze veya Paralysing gibi 20 Popeye niteliğinden herhangi birini açar. Nitelik açıkken yerleştirilen taşlar onu taşır.',
              'Geleneksel diyagram işareti olan taşlar onunla çizilir; diğerleri harf koduyla görünür ve basılı açıklamada tanıtılır. Aynı işareti paylaşan iki taş geçmişte, geri almada ve dışa aktarmada ayrı kalır.'
            ]
          }
        ]
      },
      'fairy-fen': {
        title: 'Fairy FEN',
        body: [
          'FEN alanı Joost de Heer’in tanımladığı Fairy FEN’i kabul eder: `-` öneki nötr taşı belirtir; `*1`, `*2`, `*3` taşı saat yönünde 90°, 180°, 270° döndürür. Olağan FEN harfleri anlamını korur; `N` her zaman attır.',
          {
            head: ['Taş', 'Fairy FEN'],
            rows: [
              ['Beyaz fil', '`B`'],
              ['Siyah fil', '`b`'],
              ['Nötr fil', '`-B` veya `-b`'],
              ['Beyaz fil, 90° döndürülmüş', '`*1B`'],
              ['Siyah vezir, 270° döndürülmüş', '`*3q`'],
              ['Nötr kale, 180° döndürülmüş', '`-*2R` veya `-*2r`'],
              ['Grasshopper (ters vezir)', '`*2Q`'],
              ['Nightrider (ters at)', '`*2N`']
            ]
          },
          'Diyagram için yalnızca yerleşimi içeren FEN yeterlidir. Adlandırılmış taşlar, nitelikler ve koşullar Fairy FEN’e dahil değildir; Popeye probleminde saklanır. Tahta 8 × 8’dir.'
        ]
      },
      'problem-tab': {
        title: 'Problem sekmesi',
        body: [
          {
            steps: [
              '**Koşul**: yazın, listeden `#2`, `h#2`, `s#2`, `r#2`, `ser-h#5` veya `h=2` gibi bir hazır ayar seçin ya da Popeye SStipulation ifadesi girmek için **Yapılandırılmış** moduna geçin.',
              '**Koşullar**: her satırda parametreleriyle bir veya daha fazla koşul, örneğin `Circe RexInclusive Mirror` veya `Imitator d4`. Kısaltmalar Popeye’ın kurallarına uyar. Arama alanı 242 Popeye koşulunun tamamını parametre yazımıyla kapsar. Her koşul ayrı ayrı düzenlenebilir veya kaldırılabilir.',
              '**Seçenekler**: `SetPlay`, `Try` veya `WhiteToPlay` gibi çözüm seçenekleri; 38 seçeneğin tümünde arama yapılabilir.',
              '**Yayın** (isteğe bağlı): yazar, başlık, kaynak, not ve ikizler.',
              '**Tahtaya uygula** düğmesine basın. Tahtanın altındaki açıklama koşulu, kuralları ve kullanılan adlandırılmış taşları gösterir.'
            ]
          }
        ]
      },
      'stipulations-and-parameters': {
        title: 'Koşullar, parametreler ve ikizler',
        body: [
          {
            bullets: [
              '`#2` iki hamlede mat, `h#2` iki hamlede yardımlı mat, `s#2` iki hamlede ters mat ister. `SStipulation` girmek için **Yapılandırılmış** moduna geçin. Hedef seçicide alma, devre, kanıt oyunu ve A’dan B’ye gibi 23 Popeye hedef türünün örnekleri vardır.',
              'Koşul ve seçenek listelerinde büyük/küçük harfe duyarsız önek yalnızca tek bir adı gösterdiğinde çalışır; tam ad önceliklidir. `madr` Madrasi’yi gösterir; `Circ` belirsizdir. Birkaç kaydı veya ayrıntılı parametreleri yapıştırmak için arama alanının yanındaki kod düğmesini kullanın. Popeye parametre yazımını ve uyumu çözerken denetler.',
              'Yazar, başlık, kaynak ve notu **Yayın** altında ekleyin. Her satıra bir ikiz yazın veya şablondan başlayın. İkiz seçicide 13 ikiz türü ve `ZeroPosition` vardır. Problemi uygulamak açıklamayı günceller; varsa fantezi taşları veya ikizleri görmek için genişletin.'
            ]
          }
        ]
      },
      'popeye-files': {
        title: 'Popeye dosyaları',
        body: [
          '**İçe aktar** ve **Kaydet** stüdyo başlığındadır. İçe aktarma Popeye `.inp` ve `.txt`, Olive `.olv` ve `.fen` dosyalarını okur; kaydetme biçimi sorar (Popeye `.inp` veya Olive `.olv`) ve uygulanan problemi indirir. Popeye girdi dosyası şöyle görünür:',
          { pre: POPEYE_INPUT },
          {
            bullets: [
              'Taşlar, Forsyth yerleşimi, koşul, kurallar, seçenekler, yazarlık, notlar ve ikizler korunur. Popeye yazımında `S` at, `N` Nightrider’dır.',
              'İngilizce, Almanca veya Fransızca tek bir 8 × 8 problem tahtada açılır. Almanca ve Fransızca problemler dillerini korur: düzenleme ve **Kaydet** onları aynı dilde yazar, Popeye ise kendi tablolarıyla yapılan İngilizce çeviriyi çözer.',
              'Birkaç problemli dosya koleksiyon olarak açılır: sekmelerin üstündeki çubuk her problemi yazarı ve koşuluyla listeler; önceki ve sonraki düğmeleri vardır. Tamamen görünmez taşların karesi yoktur; sayıları not olarak tutulur, **Problem** bölümünde düzenlenir ve Popeye’ye verilir. Okunamayan problem listede **Gösterilemiyor** olarak kalır.',
              'İkizleri Popeye çözer; her ikizin ilk çözümü etiketini gösterir, örneğin `b) wQd1-->c1`.'
            ]
          }
        ]
      },
      'composition-round-trip': {
        title: 'Kompozisyondan dosyaya ve geriye',
        body: [
          {
            steps: [
              'Bir konum içe aktarın veya amaçlanan kurallar için gereken adlandırılmış taşları ve nitelikleri yerleştirin. Palet değişiklikleri sonradan koyduğunuz taşlara uygulanır; tahtadaki taşlar kimliğini korur.',
              'Problem sekmesini doldurun, sonra **Tahtaya uygula** düğmesine basın. Uygulanan problemi çözmek ve varyantlarını incelemek için analizi açın.',
              'Taşınabilir dosya için **Kaydet** kullanın: Popeye için `.inp`, Olive için `.olv`. İçe aktarılan Olive problemi aynı konum, koşul, seçenekler ve ikizlerle yeniden `.olv` olarak kaydedilirse çözümü ve anahtar sözcükleri sayfa yenilendikten sonra da korunur. Vurgular, oklar ve döndürülmüş simgeler her iki biçimde de kaydedilir. İçe aktarma 1 MB’a kadar çalışır. Koleksiyonda problemi seçiciyle veya önceki/sonraki oklarıyla değiştirin; kaydetme tahtadaki problemi dışa aktarır.',
              'Görünüm için görüntü, özgün kurallar için `.inp` dosyası kullanın. Yayımlarken basılı taş sayısını, koşulları, künyeyi ve açıklamayı çözücünün sonucundan ayrı kontrol edin.'
            ]
          }
        ]
      },
      'export-sharing-and-latex': {
        title: 'Dışa aktarma, paylaşım ve LaTeX',
        body: [
          {
            bullets: [
              'PNG, JPEG ve SVG çıktıları açıklamayı, koşulları ve künyeyi içerir. SVG kaynak yazımını da gömer. Basılan problem ayrıntılarını Dışa aktarma ayarlarında kapatabilirsiniz.',
              'Paylaşım bağlantıları konumu adresin `#` işaretinden sonraki bölümünde tutar; tarayıcılar bunu sunucuya asla göndermez.',
              '[LaTeX Stüdyosu](/latex) fantezi konumlar için nötr ve döndürülmüş taşları destekleyen `diagram` paketini kullanır. LaTeX kendi işaret eşlemesini kullanır ve gösteremediği sembolleri atlayabilir veya yaklaşık çizebilir; diyagramın birebir görünümü önemliyse görüntü kullanın.',
              'Fantezi konumlarda veritabanı araması kapalıdır, çünkü Lichess ve ChessDB yalnızca klasik FEN’i anlar.'
            ]
          }
        ]
      },
      limits: {
        title: 'Sınırlar',
        body: [
          'Düzenleyicide taşları serbestçe yerleştirebilirsiniz. Koşullar Popeye problemi çözerken etkili olur. Kesin hamleleri önemliyse adlandırılmış taş kullanın. 8 × 8 tahta çeyrek dönüşlü sembolleri destekler; serbest açılar, serbest metin etiketleri ve başka tahta boyutları bu düzenleyicinin kapsamı dışındadır.'
        ]
      }
    }
  },
  export: {
    title: 'Görüntü dışa aktarma',
    intro:
      'Tahtanın üstündeki indirme düğmesine basarak [dışa aktarma sayfasını](/export) açın. İki sekmesi vardır: Tahta stili ve Dışa aktarma ayarları.',
    topics: {
      'board-style': {
        title: 'Tahta stili',
        body: [
          {
            bullets: [
              '**Hazır temalar** siyah-beyaz Baskı teması dahil 20 renk teması içerir. **Özel** canlı bir renk seçici sunar. Tonunu, doygunluğunu ve parlaklığını düzenlemek için açık veya koyu kareyi seçin. Çifti kaydetmek için son hazır ayar sayfasındaki ekleme kutusunu kullanın, ad verin (en fazla 10 karakter) ve kaydedin. Kendi ayarlarınız düzenlenebilir veya silinebilir.',
              '**Taralı koyu kareler** koyu kareleri basılı problem kitaplarının klasik görünümündeki gibi çapraz çizgilerle çizer.',
              '**Taş seti** 20 taş tasarımı arasında geçer. Seçim tahtaya, önizlemelere ve tüm çıktılara uygulanır.'
            ]
          }
        ]
      },
      'appearance-and-print': {
        title: 'Koordinatlar, çerçeveler ve kâğıt üzerindeki boyut',
        body: [
          {
            bullets: [
              '**Koordinatları göster** yatay ve dikey etiketleri denetler. **Tahta çerçevesi** ince çerçeveyi açıp kapatır. Koordinat kenarlığı ve basılan problem ayrıntıları toplam görüntü boyutunu artırır; santimetre değeri oyun tahtası içindir.',
              '**Oklar ve vurgular** düzenleyici tahtasında işaret çizdiyseniz görünür. Diyagramı onlarsız dışa aktarmak için işareti kaldırın.',
              'Tekli dışa aktarma önizlemesi yönü düzenleyiciden alır. Değiştirmek için dışa aktarmayı açmadan önce düzenleyicideki tahtayı çevirin. Kare adları aynı kalır.',
              'Popeye probleminde yalnızca tahtanın görüntüsü için **Problem ayrıntılarını diyagramın altına yaz** seçeneğini kapatın. Alt yazı normalde kompozisyon ayrıntılarını ve açıklamayı basar. SVG kaynak yazımını üst verisinde tutar.',
              'PNG ve JPEG baskı çözünürlüğü üst verisi içerir. SVG vektör çizimdir: yayın aracı SVG’yi farklı boyutta alırsa fiziksel genişliği orada ayarlayın.'
            ]
          }
        ]
      },
      'export-settings': {
        title: 'Dışa aktarma ayarları',
        body: [
          {
            steps: [
              'Bir veya daha çok **biçim** işaretleyin: PNG (kayıpsız, baskı için en iyisi), JPEG (daha küçük dosya) veya SVG (vektör, her boyuta ölçeklenir).',
              '**Kaliteyi** seçin: 1× 300 DPI, 2× 600, 3× 900, 4× 1200 DPI’dır. Yüksek kalite aynı tahta genişliğinde piksel boyutunu artırır. SVG vektör kalır.',
              'Basılı **tahta boyutunu** seçin: 4, 6 veya 8 cm ya da 4 ile 8 cm arasında bir değer yazın.',
              'İsterseniz dosyalara ad verin. Her biçime ayrı ad için adları virgülle ayırın, örneğin `image1, vector1`. Boş adlar `chessboard` olur.',
              'İsterseniz dosyaları bir arada tutmak için **Klasör adı** seçeneğini açın. Chrome ve Edge klasörün nerede oluşturulacağını sorar; diğer tarayıcılar onu ZIP arşivi olarak indirir. Birkaç biçim veya klasör varsa **ZIP indir** dosyaları tek arşivde toplar.',
              '**İndir** düğmesine basın. Bir biçim oluşturulamazsa diğerleri yine iner ve bir ileti nedenini açıklar. Toplu dışa aktarmanın ayrı ilerleme ve duraklatma denetimleri vardır.'
            ]
          }
        ]
      },
      'formats-and-sizes': {
        title: 'Biçimler ve boyutlar',
        body: [
          {
            head: ['Kalite', 'DPI', '4 cm tahta', '6 cm tahta', '8 cm tahta'],
            rows: [
              ['1×', '300', '472 px', '709 px', '945 px'],
              ['2×', '600', '945 px', '1,417 px', '1,890 px'],
              ['3×', '900', '1,417 px', '2,126 px', '2,835 px'],
              ['4×', '1,200', '1,890 px', '2,835 px', '3,780 px']
            ]
          },
          'Boyutlar yalnızca tahta içindir; koordinatlar dar bir kenarlık ekler. PNG ve JPEG dosyaları DPI değerini taşır, böylece kelime işlemciler ve baskı araçları onları seçilen fiziksel boyutta yerleştirir. SVG taş çizimlerini içine gömer, bu yüzden ek dosya olmadan her yerde açılır. Popeye kompozisyonları künyeyi ve açıklamayı tahtanın altına basabilir.'
        ]
      },
      'file-delivery': {
        title: 'Tek tek dosyalar, klasörler ve ZIP arşivleri',
        body: [
          'Dosya adı ipucu seçilen biçimlerin sırasını belirtir. Birden çok biçimde her biri için o sırayla bir ad verin veya varsayılan için boş bırakın. Alanın işaretlediği karakterleri kaldırın ve indirmeden önce çıktı listesini kontrol edin.',
          '**Klasör adı** açık değilse **İndir** dosyaları tek tek kaydeder. Klasör açıksa ve destekleniyorsa üst klasörü seçin. Çıktıları tek arşivde toplamak için **ZIP indir** kullanın. Tarayıcı art arda indirmeleri engellerse en kolay seçenek ZIP’tir.'
        ]
      },
      'copy-instead-of-download': {
        title: 'İndirmek yerine kopyalama',
        body: [
          'Tahtanın üstündeki **Kopyala** düğmesi geçerli diyagramın PNG görüntüsünü panoya koyar; belgeye, sohbete veya slayda yapıştırabilirsiniz.'
        ]
      }
    }
  },
  batch: {
    title: 'Toplu dışa aktarma',
    intro:
      '[Gelişmiş](/advanced-fen) sayfası ortak veya ayrı ayarlarla tek seferde 10’a kadar konumu dışa aktarır. Yalnızca etkin diyagramı indirin veya çalışma kâğıdı, makale ya da kurs için tümünü ZIP olarak paketleyin.',
    topics: {
      'add-positions': {
        title: 'Konum ekleme',
        body: [
          {
            bullets: [
              'Sayfayı FEN alanının üstündeki **Gelişmiş** ile açın veya geçerli konumu listeye göndermek için FEN araç çubuğunda **Ekle** düğmesine basın.',
              '**Konumlar** sekmesinde her karta bir FEN, Fairy FEN veya Popeye problemi yapıştırın. Tüm kartlar dolunca, 10’a kadar, yeni boş kart belirir. Yeşil nokta geçerli konumu gösterir; pano simgesi karta yapıştırır, yıldız favorilere kaydeder.',
              'Her kart biçimini belirtir; Popeye kartı koşulu, kuralları, taşları ve ikizleri özetler. Popeye problemi tam genişlik kaplar ve satır sonlarını korur.',
              '**İçe aktar** bir `.inp`, `.txt` veya `.fen` dosyası okur. **Tümünü temizle** listeyi boşaltmadan önce bir kez daha basmanızı ister.'
            ]
          }
        ]
      },
      'import-and-validation': {
        title: 'Toplu içe aktarma, yinelenen denetimi ve geçersiz konumlar',
        body: [
          {
            bullets: [
              '1 MB’a kadar dosya içe aktarın: her satırda bir FEN veya Fairy FEN ya da tam Popeye problem blokları kullanın. Liste 10 konum sınırına kadar yeni geçerli konumları ekler ve atlananları bildirir.',
              'Geçersiz kartlar düzeltebilmeniz için listede kalabilir, ancak önizleme ve dışa aktarma yalnızca geçerli konumları kullanır. LaTeX’e aktarma da geçerli olanları kullanır.',
              'Kartı kaldırmak onu bu listeden çıkarır. Yıldızlı konum Geçmiş’te ayrıca yönetilebilir.'
            ]
          }
        ]
      },
      'preview-and-export': {
        title: 'Önizleme ve dışa aktarma',
        body: [
          {
            steps: [
              '**Önizleme / Dışa aktar** → **Tahta stili ve önizleme** açın. Oynatıcı her konumu otomatik veya oklarla gösterir, böylece indirmeden önce listeyi kontrol edersiniz.',
              'Ekrandaki konum için renk ayarını, taralı koyu kareleri ve taş setini seçin. Her konumun kendi stili olabilir; **Tüm konumlara uygula** geçerli renkleri, taşları, koordinatları, çerçeveyi, yönü ve dışa aktarma ayarlarını tüm konumlara kopyalar.',
              '**Dışa aktarma ayarları** sekmesinde biçimleri, kaliteyi ve tahta boyutunu tekli dışa aktarma sayfasındaki gibi seçin, sonra ZIP’i indirin. Bir dosya oluşturulamazsa ZIP diğer dosyaları yine içerir ve bir ileti eksik olanı belirtir.'
            ]
          }
        ]
      },
      'playback-and-styling': {
        title: 'Oynatma, konuma özel ayarlar ve ortak stil',
        body: [
          'Beklemeden incelemek için Önceki veya Sonraki, otomatik geçiş için Oynat düğmesini kullanın. Aralığı oynatma çubuğundaki saniyeyle değiştirin. Önizleme tahtası düzenlenebilir; bu, listedeki seçili konumu günceller.',
          '**Tüm konumlara uygula** kapalıyken değişiklikler baktığınız konuma uygulanır. Geçerli ayarları tüm listede kullanmak için açın, sonra ayrıca biçimlendirdiğiniz diyagramları yeniden kontrol edin. Etkin diyagramı konum sayacı gösterir.'
        ]
      },
      'smart-file-naming': {
        title: 'Akıllı adlandırma, etkin olanı veya ZIP indirme',
        body: [
          {
            bullets: [
              '`Tactic` yazarsanız liste sırasıyla `Tactic-1`, `Tactic-2` vb. oluşur.',
              '`Sicilian[1-4], Trap[5-6]` yazarsanız ilk grup `Sicilian-1` ile `Sicilian-4` arasında, ikinci grup `Trap-1` ile başlayarak numaralanır. Form etkin diyagramın adını önizler.',
              '**Etkin olanı indir** yalnızca önizlemedeki konumu seçilen biçimlerde dışa aktarır. **ZIP indir** tüm geçerli konumları paketler. Birkaç biçim seçiliyse her konum birkaç dosya üretebilir.'
            ]
          }
        ]
      },
      'send-the-batch-to-latex': {
        title: 'Listeyi LaTeX’e gönderme',
        body: [
          'Önizlemenin altındaki **Tümünü LaTeX Stüdyosu’nda aç** her geçerli konumu LaTeX Stüdyosu’na aktarır. Projede yalnızca dokunulmamış başlangıç konumu varsa değiştirilir; aksi halde konumlar sona eklenir ve yinelenenler atlanır.'
        ]
      }
    }
  },
  latex: {
    title: 'LaTeX Stüdyosu',
    intro:
      '[LaTeX Stüdyosu](/latex) 100’e kadar konumu kitaplar, bültenler ve problem derlemeleri için LaTeX’e dönüştürür. Kaynağı tarayıcınızda yazar; siz pdfLaTeX veya Overleaf ile derlersiniz.',
    topics: {
      workflow: {
        title: 'İş akışı',
        body: [
          {
            steps: [
              '**Diyagramlar** sekmesinde konumları ve ayrıntılarını ekleyin.',
              '**Belge** sekmesinde düzeni, alt yazı stilini, boyutu ve çıktı türünü seçin.',
              '**Dışa aktar** sekmesinde önizlemeyi kontrol edin, sonra `.tex` dosyasını indirin veya kodu kopyalayın.',
              'Dışa aktarma sekmesinde gösterilen komutlarla derleyin.'
            ]
          }
        ]
      },
      'diagrams-tab': {
        title: 'Diyagramlar sekmesi',
        body: [
          {
            bullets: [
              'Soldaki liste tüm diyagramları baskı sırasıyla gösterir; yazar, koşul veya FEN ile aranabilir.',
              '**Ekle** metinden veya dosyadan konum eklemek için bir pencere açar. İçindeki **Geçmişten** kayıtlı konumları ekler.',
              'Sağdaki düzenleyici FEN’i, bu diyagramın alt yazı stilini, koşulu, ödülü, yazarı (`Surname, First name`; birden çoksa `;` ile ayrılır) ve kaynağı ayarlar. **Tüm diyagramlarda kullan** bunları her diyagrama kopyalar.',
              '**Çözüm** alt yazıyı, notu ve Çözümler bölümünde basılan çözümü içerir.',
              '“Açıklamalı tahta” düzeninde **İşaretler** `e4 d5` gibi kareleri, daire içine alınan kareleri ve `e2-e4 g1-f3` gibi okları alır.',
              'Düzenleyicinin üstündeki oklar önceki veya sonraki diyagrama geçer, sırasını değiştirir, çoğaltır veya siler.'
            ]
          }
        ]
      },
      'bulk-import-and-history': {
        title: 'Metinden, dosyadan, geçmişten veya listeden diyagram ekleme',
        body: [
          {
            bullets: [
              'Bir konum veya liste yapıştırmak, konum dosyası açmak ya da başlangıç konumunu eklemek için **Ekle** açın. Pencere kaç konumun tanındığını ve kaçının sığdığını gösterir.',
              'FEN ve Fairy FEN için her satıra bir konum yazın; isterseniz dikey çizgiyle ayrılmış künye ekleyin, örneğin `4k3/8/8/8/8/8/8/4K3 w - - 0 1 | Loyd, Sam | Example | #2`.',
              'Tam Popeye bloklarını satır sonlarıyla yapıştırın; varsa yazar, kaynak ve koşul alt yazı alanlarına okunur. **Geçmişten** seçicisi yazımı yeniden girmeden kayıtlı konumları ekler.',
              'Toplu dışa aktarmadaki **Tümünü LaTeX Stüdyosu’nda aç** geçerli diyagramları projeye gönderir. Dokunulmamış başlangıç projesi değiştirilir; aksi halde yeni konumlar 100 diyagram sınırı içinde eklenir.'
            ]
          }
        ]
      },
      'captions-and-metadata': {
        title: 'Problem künyesi, oyun alt yazıları ve çözümler',
        body: [
          'Problem bilgisi olarak koşul, ödül, besteci ve kaynağı kullanın. Genişletilmiş alanlarda ithaf, esin kaynağı, sürüm, koşullar ve ikizler bulunur. Oyun tarzı alt yazılarda Beyaz, Siyah, etkinlik ve tarih alanları vardır. Alt yazı, not ve çözüm metni için **Çözüm**, çözümleri sonda basmak için **Çözümler bölümü** seçeneğini kullanın.',
          'Her diyagram belgenin alt yazı stilini koruyabilir veya kendi stilini kullanabilir. **Tüm diyagramlarda kullan** seçeneğini yalnızca kaynak diyagramın künyesini kontrol ettikten sonra kullanın. Diyagramların sırasını öne/arkaya taşıma ile değiştirin; liste sırası baskı sırasıdır.'
        ]
      },
      'diagram-marks': {
        title: 'Diyagrama özel yön, vurgu, daire ve oklar',
        body: [
          'Desteklenen yerde FEN’i yeniden yazmadan diyagramı çevirin. “Problem diyagramı” düzeni Beyaz’ı her zaman altta, koordinatsız basar ve taş sayısını koşulun yanına yazar. **Açıklamalı tahta** düzeninde vurgu için `e4 d5` gibi kareler, daire için `f7`, ok için `e2-e4 g1-f3` gibi çiftler kullanın. Her türe kendi rengini verin. Düzenleyicinin işaretlediği kare veya okları dışa aktarmadan önce düzeltin.',
          'Belge tahtaları standart siyah-beyaz Baskı stilini kullanır. Önizleme paket işaretlerini kâğıt üzerinde gösterir; yayımlamadan önce kaynağı LaTeX’te çalıştırıp son PDF’i kontrol edin.'
        ]
      },
      layouts: {
        title: 'Düzenler',
        body: [
          {
            head: ['Düzen', 'Paket', 'En uygun kullanım'],
            rows: [
              ['Klasik tahta', '`skak`', 'Koordinatlı sade diyagramlar.'],
              [
                'Açıklamalı tahta',
                '`chessboard`',
                'Oklar, vurgular, daireler, koordinatlar ve hamle sırası.'
              ],
              [
                'Problem diyagramı',
                '`diagram`',
                'Yazar, kaynak, ödül, koşul ve taş sayısıyla taralı problem kitabı tahtaları. Fantezi konumlar için tek düzen.'
              ]
            ]
          }
        ]
      },
      'caption-styles': {
        title: 'Alt yazı stilleri',
        body: [
          {
            head: ['Stil', 'Tahtanın çevresindeki metin'],
            rows: [
              [
                'Problem',
                'Üstte numara ve künye; sol altta (beyaz+siyah), sağ altta koşul.'
              ],
              [
                'Etüt',
                'Üstte numara ve künye; altta ortalı koşul ve taş sayısı.'
              ],
              [
                'Oyun',
                'Üstte Beyaz, Siyah, etkinlik ve tarih; altta alt yazı ve hamle sırası.'
              ],
              ['Sade', 'Yalnızca üstte numara, altta koşul.'],
              ['Klasik', 'Her şey tahtanın altında alt alta.']
            ]
          },
          'Belge sekmesi varsayılan stili belirler; her diyagram bunu değiştirebilir.'
        ]
      },
      'document-tab': {
        title: 'Belge sekmesi',
        body: [
          {
            bullets: [
              '**Tahta boyutu**: Çok küçük, Küçük, Normal veya Büyük. **Satır başına diyagram**: düzene bağlı olarak 1–4. Tahta sütundan genişse düzen denetimi uyarır ve sığan bir sütun sayısı önerir.',
              '**Diyagramları numaralandır** No. 1, No. 2 diye basar; **Çözümler bölümü** tüm çözümleri sonda listeler. “Klasik tahta” ve “Açıklamalı tahta” düzenleri koordinatları ve taş sayısını gösterebilir. “Açıklamalı tahta” hamle sırası işareti de sunar.',
              'Tam belge için: başlık, belge yazarı, kâğıt (A4, A5, Letter), yazı boyutu (10, 11, 12 pt), sınıf (article, report, book) ve 5–50 mm kenar boşlukları.'
            ]
          },
          {
            head: ['Çıktı', 'Ne elde edersiniz'],
            rows: [
              [
                'Belge',
                '\\documentclass ile \\end{document} arasında eksiksiz bir .tex dosyası. Olduğu gibi derlenir.'
              ],
              [
                'Parça',
                'Kendi belgenize yapıştırmak için yalnızca \\usepackage satırı ve diyagramlar.'
              ],
              [
                'Şekil',
                'PDF şekli için diyagramlara göre kırpılmış bağımsız belge.'
              ]
            ]
          }
        ]
      },
      'export-tab': {
        title: 'Dışa aktarma sekmesi',
        body: [
          {
            bullets: [
              'Sayaçlar diyagram, satır ve kilobayt sayısını gösterir.',
              '**Dosya adını** girin, sonra **İndir** ile `.tex` dosyasını indirin veya **Kopyala** ile kodu kopyalayın.',
              '**Önizleme** diyagramları kâğıt üzerinde çizer; **Kod** söz dizimi renklendirilmiş kaynağı gösterir.',
              '**Kur** ve **Derle** düzeniniz ve çıktınız için tam `tlmgr install` ve `pdflatex` komutlarını gösterir.'
            ]
          }
        ]
      },
      'compile-the-document': {
        title: 'Belgeyi derleme',
        body: [
          {
            bullets: [
              '**Hiçbir şey kurmadan**: Overleaf’te proje oluşturun, Belge çıktısını yapıştırıp derleyin. Seçilen düzenin gerektirdiği paketi kullanın.',
              '**TeX Live veya TinyTeX**: Dışa aktarma sekmesindeki kurulum komutunu, ardından `pdflatex chess-diagrams.tex` komutunu çalıştırın.',
              '**MiKTeX** (Windows) eksik paketleri ilk kullanımda kurar. **MacTeX** (macOS) bunları zaten içerir.',
              'Paket yollarını `kpsewhich skak.sty chessboard.sty diagram.sty` ile kontrol edin; her dosya bir yol yazdırmalıdır.'
            ]
          }
        ]
      },
      projects: {
        title: 'Projeler',
        body: [
          {
            bullets: [
              'Proje tarayıcınıza otomatik kaydedilir ve sonraki ziyaretinizde yerindedir.',
              '**Projeler → Projeyi kaydet** projeyi `.json` dosyası olarak indirir, **Proje aç** geri yükler. **Yeni proje** boş proje başlatır.',
              '**Geri al** diyagram silmeyi, yeni proje başlatmayı veya dosya açmayı geri alır.'
            ]
          }
        ]
      },
      'project-library': {
        title: 'Kayıtlı projeler, kitaplık ve proje JSON dosyası',
        body: [
          '**Projeler → Kayıtlı projeler** bu cihazdaki kayıtlı projeleri listeler. Projeler arasında oradan geçin veya kitaplıkta silip geri yükleyin. **Yeni proje** ayrı bir proje başlatır. **Projeyi kaydet** düzenlenebilir JSON dışa aktarır; **Proje aç** proje JSON dosyasını ayrı proje olarak alır. `.tex` çıktısı yayın içindir ve proje yedeğinin yerini tutmaz.',
          'Taşımanız veya kurtarmanız gereken her yayın için proje JSON dosyası saklayın. Kitaplık tarayıcıya özeldir; giriş yapmak bu projeleri başka cihaza taşımaz.'
        ]
      },
      'safe-output': {
        title: 'Güvenli çıktı',
        body: [
          'Metin alanları LaTeX için kaçışlanır; `#2`, `50%` veya `R&D` ifadelerini olduğu gibi yazabilirsiniz. Geçersiz konumlar atlanmış olarak listelenir; son belgeyi dışa aktarmadan önce yazımlarını düzeltin. Ayrıntı alanları 500, çözümler 2.000 karaktere kadar alır.'
        ]
      }
    }
  },
  history: {
    title: 'Geçmiş ve favoriler',
    intro:
      'ChessViewer üzerinde çalıştığınız konumları hatırlar. [Geçmiş](/fen-history) onları bulmanızı, yeniden yüklemenizi ve düzenlemenizi sağlar.',
    topics: {
      lists: {
        title: 'Listeler',
        body: [
          {
            bullets: [
              '**Etkin** son konumlarınızı en yeniden başlayarak, sabit sınır olmadan tutar. Bu tarayıcının IndexedDB’sinde saklanırlar.',
              '**Favoriler** Kaydet düğmesi veya karttaki yıldızla işaretlediğiniz konumlardır. Favoriler asla arşivlenmez veya kırpılmaz.',
              '**Arşiv** eski konumları ortadan kaldırmadan kenarda tutar. Etkin listeye döndürmek için konumu yeniden etkinleştirin. Kendiniz silmedikçe hiçbir şey kaldırılmaz.'
            ]
          }
        ]
      },
      status: {
        title: 'Durum',
        body: [
          {
            head: ['Rozet', 'Anlamı'],
            rows: [
              ['Yeni', 'Son 7 günde kullanıldı'],
              ['Eskiyor', 'Son kullanımın üzerinden 7–30 gün geçti'],
              ['Eski', '30 gün veya daha uzun süredir kullanılmadı'],
              [
                'Arşiv',
                '90 gün kullanılmayan uygun konumlar otomatik olarak Arşiv’e taşınır'
              ]
            ]
          }
        ]
      },
      'autosave-and-duplicates': {
        title: 'Otomatik kayıt ve yinelenenler',
        body: [
          {
            bullets: [
              'Düzenlerken her oturumun tek bir **Taslak** kartı son değişiklikten birkaç saniye sonra yerinde güncellenir. Otuz düzenleme asla otuz kart oluşturmaz.',
              'Geçmiş’te zaten bulunan konumu kaydetmek kopya eklemez, o kartı günceller. Taşlar, hamle sırası, rok ve geçerken alma eşleşiyorsa iki konum aynı sayılır; hamle sayaçları yok sayılır. Popeye problemlerinde koşul, kurallar ve seçenekler de karşılaştırılır.',
              '**Kaydet** düğmesine basmak, kartı yıldızlamak veya başlık ya da not eklemek taslağı otomatik kaydın asla üzerine yazmadığı kalıcı karta dönüştürür.'
            ]
          }
        ]
      },
      'drafts-versus-move-tree': {
        title: 'Taslaklar, kalıcı kartlar ve hamle ağacı',
        body: [
          'Çalışma taslağı aynı oturumdaki düzenlemeleri izler. Bilinçli kayıt veya düzenlenen başlık, not ya da etiket onu yeniden kullanılabilir karta dönüştürür. Sonraki düzenlemeler o kartın yerini almadan başka taslak oluşturabilir. Kartı yeniden açmak onun konumundan başlar, özgün analiz ağacını yeniden kurmaz.',
          'İkisi de gerekiyorsa ikisini de saklayın: konumu Geçmiş’e kaydedin, analiz panelinden Stockfish analizini PGN veya Popeye sonucunu metin olarak dışa aktarın.'
        ]
      },
      'find-a-position': {
        title: 'Konum bulma',
        body: [
          {
            bullets: [
              '**Durum**, **tür**, **etiket**, **kaynak** (Elle giriş, Dışa aktarma, Sürükle bırak) ve **Başlangıç** / **Bitiş** tarih aralığına göre süzün. Son etkinliğe, oluşturma tarihine veya başlığa göre sıralayın.',
              '**Ara** FEN’i, başlığınızı, notlarınızı ve etiketlerinizi, Popeye problemlerinde ise yazarı, başlığı, koşulu ve kuralları arar.',
              '**Yükle** konumu düzenleyicide açar; klasik konumlar Standart’ta, fantezi konumlar Fantezi satranç’ta açılır.'
            ]
          }
        ]
      },
      'card-actions': {
        title: 'Konumları yükleme, kopyalama, etiketleme ve seçme',
        body: [
          {
            bullets: [
              '**Yükle** etkin kartı ilgili düzenleyicide açar. FEN veya Popeye yazımı için kopyalama simgesini kullanın. Kalem kartın başlığını, notlarını ve etiketlerini düzenler; sınırlar başlıkta 120, notlarda 4.000 karakter ve her biri 32 karaktere kadar 16 etikettir.',
              '**Arşivle** kartı etkin listeden gizler. Arşiv’de geri getirmek için **Yeniden etkinleştir**, kullanımdan kaldırmak için **Sil** düğmesine basın. Silmek favorinin yıldızını kaldırmaktan farklıdır.',
              'Grup işlemi için kart onay kutularını kullanın. Komutlar geçerli listeye bağlıdır. Küçük aktarım için seçili kartları, yedek için tüm geçmişi dışa aktarın.'
            ]
          }
        ]
      },
      'details-for-composers': {
        title: 'Besteciler için ayrıntılar',
        body: [
          {
            bullets: [
              'Her kart türünü, taş sayısını, Popeye problemlerinde ayrıca yazarı, başlığı, koşulu ve kuralları gösterir.',
              'Turnuva adı, fikir veya sürüm notu gibi kendi **başlık**, **not** ve **etiketlerinizi** kalemle ekleyin.',
              'Kartları seçip tek adımda favorileyin, arşivleyin, yeniden etkinleştirin veya dışa aktarın. **Dışa aktar** JSON dosyası kaydeder, **İçe aktar** var olan konumların üzerine yazmadan geri birleştirir.'
            ]
          }
        ]
      },
      'sync-between-devices': {
        title: 'Cihazlar arasında eşitleme',
        body: [
          {
            bullets: [
              'Giriş yaptığınızda her kart ayrı ayrı eşitlenir. Farklı cihazlarda farklı alanlardaki değişiklikler, örneğin birinde başlık, diğerinde etiketler, birleştirilir.',
              'Aynı alan eşitlemeden önce iki cihazda değişirse tüm cihazlar aynı sürümde karar kılar, diğeri kartta saklanır. **Çakışma** rozeti onu kullanmanızı, farklı konumu ayrı kart olarak saklamanızı veya kapatmanızı sağlar.',
              'Arşiv ve silme durumu eşitlemede izlenir; böylece eski bir çevrimdışı kopya silinen kartı geri getirmez. Konumu sonra geri almak istiyorsanız Arşiv’i kullanın.'
            ]
          }
        ]
      }
    }
  },
  settings: {
    title: 'Ayarlar ve hesap',
    intro:
      '[Ayarlar](/settings) tercihlerinizi, verilerinizi ve giriş yaptıysanız hesabınızı ve güvenliğinizi içerir.',
    topics: {
      'settings-pages': {
        title: 'Ayar sayfaları',
        body: [
          {
            head: ['Sayfa', 'Neyi denetler'],
            rows: [
              ['Hesap', 'Görünen ad, hesap ayrıntıları ve bulut eşitleme.'],
              [
                'Görünüm ve erişilebilirlik',
                'Açık, Koyu veya Sistem teması; Varsayılan veya Yüksek kontrast; renk görme modu (döteranopi, protanopi, tritanopi), azaltılmış hareket ve sürükleme hassasiyeti.'
              ],
              [
                'Tahta stili',
                'Tahta ve çıktılar için kare renkleri ve taş seti.'
              ],
              [
                'Güvenlik',
                'İki adımlı doğrulama, şifre değişiklikleri, tüm cihazlardan çıkış ve son güvenlik etkinliği. Yalnızca giriş yapılmış hesaplar.'
              ],
              [
                'Veri yönetimi',
                'Her birinin kendi Temizle düğmesi olan kategori başına depolama, JSON yedek dışa ve içe aktarma, FEN geçmişini temizleme veya tüm verileri sıfırlama.'
              ]
            ]
          }
        ]
      },
      'device-preferences': {
        title: 'Tema, kontrast, hareket ve sürükleme hassasiyeti',
        body: [
          '**Sistem** işletim sisteminizin temasını izler. **Yüksek karşıtlık** uygulama denetimlerini daha ayırt edilir kılar. Renk görme modları arayüzü döteranopi, protanopi veya tritanopi ile önizler; dışa aktarılan diyagramlar etkilenmez. Tahta stili uygulamanın açık veya koyu görünümünden ayrıdır.',
          'Sistem hareketini, azaltılmış veya tam hareketi seçin. Sürükleme hassasiyeti Düşük (istemsiz dokunuşları yok sayar) ile Yüksek (daha çabuk alır) arasındadır; hareket zorsa tıklayarak veya dokunarak yerleştirin.'
        ]
      },
      'accounts-and-sync': {
        title: 'Hesap ve eşitleme',
        body: [
          {
            bullets: [
              'Hesap isteğe bağlıdır. Geçmişi ve ayarları cihazlar arasında eşitlemek için [Kayıt ol](/auth/sign-up) sayfasında oluşturun; ilk girişte uygun yerel geçmiş ve tercihler yüklenebilir. Eşitleme indirilen dosyaları veya tüm tarayıcı çalışma alanını taşımaz.',
              'Veriler Supabase’de satır düzeyinde güvenlikle saklanır: satırlarınızı yalnızca sizin hesabınız okuyup yazabilir.',
              'Ek koruma için Güvenlik altında **iki adımlı doğrulamayı** açın. Giriş o zaman doğrulayıcı uygulamanızdan kod ister.',
              'Hesabınızı ve tüm bulut verilerini silmek için Hesap altındaki **Hesabı sil** düğmesini kullanın veya {email} adresine yazın.'
            ]
          }
        ]
      },
      'account-management': {
        title: 'Hesap profili, e-posta ve şifre kurtarma',
        body: [
          {
            bullets: [
              'Hesap oluşturmak için [Kayıt ol](/auth/sign-up) sayfasını açın, sonra e-posta adresini doğrulayın. Giriş yapamıyorsanız [Şifremi unuttum](/auth/forgot-password) sayfasını açın ve e-postanıza gönderilen bağlantıyla yeni şifre belirleyin.',
              'Hesap bölümünde görünen adınızı kalemle düzenleyin. E-posta adresini değiştirmek için **E-postayı güncelle** kullanın ve yeni adresteki bağlantıyı izleyin. Değişiklik onaylanana dek geçerli adres kullanımda kalır.',
              '**Hesap ayrıntıları** giriş yöntemini, üyelik tarihini, son girişi, kullanıcı kimliğini ve destek doğrulama kimliğini gösterir. Sonuncusunu destek ekibi istediğinde verin.'
            ]
          }
        ]
      },
      'two-factor-recovery': {
        title: 'İki adımlı doğrulama, kurtarma kodları ve oturumlar',
        body: [
          {
            bullets: [
              'İki adımlı doğrulamayı **Güvenlik** bölümünde açın. Hesabı doğrulayıcı uygulamaya ekleyin, sonra doğrulama kodunu girerek kurulumu bitirin.',
              'Kurtarma kodlarını güvenli yerde saklayın. Doğrulayıcı elinizde değilse girişi doğrularken kurtarma kodu seçeneğini kullanın. Kullanılmış kod yeniden kullanılamaz.',
              '**Son etkinlik** altında şifre değişikliği veya başarısız giriş gibi son güvenlik olaylarını inceleyin. Tanımadığınız bir olay görürseniz **Her yerden çıkış yap** kullanın ve şifrenizi değiştirin.'
            ]
          }
        ]
      },
      backups: {
        title: 'Yedekler',
        body: [
          {
            bullets: [
              '**Verileri dışa aktar** tahtalarınızın, geçmişinizin ve tercihlerinizin JSON yedeğini bu tarayıcıdan indirir.',
              '**Verileri içe aktar** yedeği geri yükler: dosyadaki ayarlar geçerli olanların yerini alır, geçmiş ise kayıtlı olanla birleştirilir.',
              'Bu sitenin tarayıcı verilerini temizlemek hesabın eşitlemediği çalışmaları da silebilir. Önce yedek dışa aktarın ve LaTeX projelerinizi ayrıca kaydedin.'
            ]
          }
        ]
      },
      'backup-scope': {
        title: 'Yedek ve bulut eşitleme neleri içerir',
        body: [
          {
            head: ['Öğe', 'Nasıl saklanır veya aktarılır'],
            rows: [
              [
                'Geçmiş ve favoriler',
                'Hesap eşitleme, Geçmiş JSON dosyası veya Ayarlar → Verileri dışa aktar.'
              ],
              [
                'Desteklenen tercihler',
                'Hesap eşitleme veya Ayarlar JSON yedeği.'
              ],
              [
                'LaTeX projeleri',
                'Her proje için proje JSON dosyasını kaydedin. Proje kitaplığı hesabınızla eşitlenmez.'
              ],
              [
                'Motor değerlendirmeleri',
                'Yerel önbellek. Önemli sonuçları analiz indirme düğmesiyle kaydedin.'
              ],
              [
                'PNG, JPEG, SVG ve ZIP dosyaları',
                'İndirilen dosyaları kendi klasörlerinizde veya yedeğinizde saklayın.'
              ]
            ]
          },
          'Ayarlar 64 MB’a kadar JSON yedeği kabul eder. Ayarları geri yükledikten veya kategori temizledikten sonra sayfayı yenileyin ki açık uygulama tercihleri yeniden okusun. **Tahta ve görünüm** kategorisini temizlemek önbellekteki motor sonuçlarını da siler. Verileri temizlemeden önce yedek alın.'
        ]
      }
    }
  },
  notation: {
    title: 'Konum yazımı',
    intro:
      'Klasik konumu tanımlamak için FEN, görsel semboller eklemek için Fairy FEN, kuralları ve künyesiyle tam kompozisyonu korumak için Popeye girdisi kullanın.',
    topics: {
      'fen-fields': {
        title: 'Altı FEN alanı',
        body: [
          { pre: START_POSITION },
          {
            head: ['Alan', 'Ne girilir'],
            rows: [
              [
                '1. Yerleşim',
                '8. yataydan 1. yataya, / ile ayrılmış sekiz yatay. Her yatayı a’dan h’ye okuyun. 1–8 rakamları ardışık boş kareleri gösterir.'
              ],
              ['2. Hamle sırası', '`w / b`'],
              [
                '3. Rok',
                'K ve Q Beyaz’ın kısa ve uzun, k ve q Siyah’ın rok haklarıdır. Hak yoksa - yazın.'
              ],
              [
                '4. Geçerken alma',
                '3. veya 6. yataydaki hedef kare, yoksa -. Hedef, piyonun durduğu değil üzerinden geçtiği karedir.'
              ],
              [
                '5. Yarım hamle sayacı',
                'Son alma veya piyon hamlesinden beri geçen yarım hamleler; 0’dan başlar.'
              ],
              [
                '6. Hamle numarası',
                '1’den başlar ve Siyah’ın hamlesinden sonra artar.'
              ]
            ]
          },
          'Beyaz için `K Q R B N P`, Siyah için `k q r b n p` kullanın. Diyagramlar için yalnızca yerleşim de kabul edilir, `w - - 0 1` eklenir. Diğer bilgileri verecekseniz altı alanın tümünü verin. Motor konumu kurallı oyun konumu olarak analiz edemese bile düzenleyici onu gösterim için kabul eder.'
        ]
      },
      'worked-examples': {
        title: 'Açıklamalı örnekler',
        body: [
          'Bu geçerken alma örneğinde Beyaz’ın piyonu e5’te, Siyah’ınki iki karelik hamleden sonra d5’tedir ve Beyaz d6’da alabilir. Alanları incelemek için aynı satırı düzenleyiciye yapıştırın.',
          { pre: EN_PASSANT_POSITION },
          'Bu Fairy FEN örneğinde `-*2Q` tek bir karedir: e5’te 180° döndürülmüş nötr vezir işareti. Hareket kuralı taşımaz.',
          { pre: FAIRY_POSITION }
        ]
      },
      'choose-notation': {
        title: 'FEN, Fairy FEN, Popeye ve PGN',
        body: [
          {
            head: ['Biçim', 'Neyi korur', 'Nerede kullanılır'],
            rows: [
              [
                'FEN',
                'Tek bir klasik konum ve hamle bilgisi.',
                'Standart, Geçmiş, görüntü dışa aktarma, toplu dışa aktarma, LaTeX.'
              ],
              [
                'Fairy FEN',
                'Nötr, döndürülmüş veya işaret sembollü tek konum.',
                'Fantezi Satranç Stüdyosu, Geçmiş, görüntü ve toplu dışa aktarma, fantezi düzenli LaTeX.'
              ],
              [
                'Popeye .inp, Olive .olv',
                'Konumla birlikte problem kuralları, adlandırılmış taşlar, nitelikler, ikizler ve künye.',
                'Fantezi Satranç Stüdyosu/Popeye ve desteklenen diyagram içe aktarıcıları.'
              ],
              [
                'PGN',
                'Hamle dizisi ile isteğe bağlı varyant ve açıklamalar.',
                'Stockfish analizinden indirin. FEN alanı PGN değil, konum metni bekler.'
              ]
            ]
          },
          'ChessViewer’ın Fairy FEN’i bir diyagram yazımıdır. Fairy-Stockfish’in varyant FEN’i farklı bir kural kullanır; rastgele varyant harfleri burada adlandırılmış taş tanımlamaz.'
        ]
      },
      'input-limits': {
        title: 'Doğrulama ve girdi sınırları',
        body: [
          {
            bullets: [
              'Her yatay sekiz kareye tamamlanmalıdır. Yedi eğik çizgiyi ve doğru büyük/küçük harfi kontrol edin.',
              'Hamle sırası `w` veya `b` olmalıdır. Rok harfleri yinelenemez; geçerken alma `-` ya da a–h dikeyinin ardından 3 veya 6 kabul eder.',
              'Yarım hamle sayacı negatif olmayan tam sayıdır. Hamle numarası en az 1 olmalıdır.',
              'Konum sınırları FEN için 93, Fairy FEN için 285, tek bir Popeye problemi için 32.768 karakterdir. **İçe aktar** düğmelerinin ayrı dosya boyutu sınırları vardır.'
            ]
          },
          'Popeye `Pieces` satırında at için `S`, Nightrider için `N` kullanın. Olağan FEN ve Fairy FEN’de at `N`’dir. İçe aktarılabilir örnek için [Popeye dosyaları](/docs/fairy-chess) bölümüne bakın.'
        ]
      }
    }
  },
  shortcuts: {
    title: 'Klavye ve dokunma',
    intro:
      'Her düzenleyici faresiz çalışır. macOS’ta tabloda [[Ctrl]] yazan yerde [[Cmd]] kullanın. Metin alanına yazarken kısayollar yok sayılır.',
    topics: {
      editor: {
        title: 'Düzenleyici',
        body: [
          {
            head: ['Tuşlar', 'İşlem'],
            rows: [
              ['[[Ctrl]] + [[Z]]', 'Geri al'],
              ['[[Ctrl]] + [[Y]] veya [[Ctrl]] + [[Shift]] + [[Z]]', 'Yinele'],
              ['[[←]] ve [[→]], analiz açıkken', 'Önceki ve sonraki hamle'],
              ['[[↑]] ve [[↓]], analiz açıkken', 'Hattın başı ve sonu'],
              ['[[F]]', 'Tahtayı çevir'],
              ['[[Delete]] veya [[Backspace]]', 'Seçili taşı kaldır'],
              ['[[Esc]]', 'Geçerli seçimi iptal et veya pencereyi kapat']
            ]
          }
        ]
      },
      board: {
        title: 'Tahta',
        body: [
          {
            head: ['Tuşlar', 'İşlem'],
            rows: [
              ['[[Tab]]', 'Odağı tahtaya taşı'],
              ['Ok tuşları', 'İmleci kareler arasında taşı'],
              [
                '[[Enter]] veya [[Space]]',
                'İmlecin altındaki taşı al, sonra yerleştir'
              ],
              [
                '[[Delete]] veya [[Backspace]]',
                'İmlecin altındaki taşı kaldır'
              ],
              ['[[Esc]]', 'Alınan taşı yerine koy']
            ]
          },
          'Ekran okuyucu tüm konumu ve her değişikliği duyurur. Palet taşı [[Enter]] ile alınıp aynı tuşlarla tahtaya yerleştirilebilir.'
        ]
      },
      palette: {
        title: 'Palet kısayolları',
        body: [
          {
            head: ['Tuşlar', 'İşlem'],
            rows: [
              [
                '1–6',
                'Şah, vezir, kale, fil, at, piyon seçer. Geçerli renk korunur.'
              ],
              [
                'Fantezi’de 7–0',
                'Daire, çarpı, kare, üçgen seçer (7, 8, 9, 0). Yıldız ve dama palettedir.'
              ],
              [
                'C / Shift+C',
                'Rengi ileri / geri değiştirir. Fantezi’de Nötr de vardır.'
              ],
              [
                'Fantezi’de R / Shift+R',
                'Seçili sembolü saat yönünde / tersine döndürür.'
              ],
              [
                'Hamle üzerinde Shift+F10',
                'Hamlenin varyant ve açıklama menüsünü açar.'
              ]
            ]
          },
          'Palet kısayolu odağı tahtaya taşır. Seçili taşı yerleştirmek için ok tuşlarını ve Enter veya Space tuşunu kullanın.'
        ]
      },
      'touch-and-pointer': {
        title: 'Dokunma, işaretçi ve klavye alternatifleri',
        body: [
          {
            bullets: [
              'Önce palet taşına, sonra kareye dokunun veya tıklayın. Tahtadaki bir taşı taşımak için onu, ardından hedefini seçin. İptal için kaynağı yeniden seçin. Paletten seçilen taş art arda yerleştirilebilir.',
              'Vurgu veya Ok modunu tıklama, dokunma veya klavyeyle kullanın. Taş yerleştirmek ve ok çizmek için sürüklemek şart değildir.',
              'Denetimler arasında Tab ile ilerleyin, Shift+Tab ile geri dönün. Tahta tek bir Tab durağıdır; oklar görünen yönde kareler arasında gezinir. Odak tahtadan veya okla denetlenen alanlardan çıkınca sayfa olağan şekilde kayar.',
              'Pencereyi kapatmak veya tahta aracından çıkmak için Escape kullanın. Odak pencereyi açtığınız denetime döner. Kontrast, hareket ve dokunma hassasiyeti için [Görünüm ve erişilebilirlik](/settings?tab=appearance) bölümüne bakın.'
            ]
          }
        ]
      }
    }
  },
  troubleshooting: {
    title: 'Sorun giderme',
    intro:
      'Ekranda gördüğünüze göre çözüm bulun. Adımları adı geçen denetimlerle izleyin.',
    topics: {
      'board-does-not-update': {
        title: 'Tahta güncellenmiyor veya taş oynamıyor',
        body: [
          {
            bullets: [
              'Yazım geçersizken tahta son geçerli konumu gösterebilir. Alanın altındaki hataya bakın ve [altı alan açıklamasını](/docs/notation) kullanın.',
              'Hamle sırasının kimde olduğunu ve **Satranç kurallarını uygula** seçeneğinin açık olup olmadığını kontrol edin. Tahtanın yanında, Bilgisayar analizi açıksa Motor ayarlarında kapatın. Taş oynatmadan önce Sil, Vurgula veya Ok modundan çıkmak için [[Escape]] tuşuna basın.',
              'Sürükleme sayfayı kaydırıyorsa önce taşa, sonra hedefine dokunun veya tahtaya odaklanıp [klavye denetimlerini](/docs/shortcuts) kullanın. [Sürükleme hassasiyeti](/settings?tab=appearance) sürüklemenin ne kadar kolay başladığını değiştirir.'
            ]
          }
        ]
      },
      'engine-does-not-start': {
        title: 'Motor başlamıyor veya eksik sonuç bildiriyor',
        body: [
          {
            bullets: [
              'Paneldeki güç anahtarını kontrol edin ve ilk kullanımda motor dosyalarının inmesini bekleyin. Yükleme başarısız olursa sağlam bir bağlantıyla yeniden deneyin.',
              'Stockfish analize uygun klasik bir konum bekler. Şahları, piyonları, hamle sırasını ve hamle bilgisini kontrol edin. Fantezi kompozisyon için Fantezi Satranç Stüdyosu’nu açın ve Popeye’ı başlatmadan önce problemi uygulayın.',
              'Popeye araması eksikse süre sınırını kontrol edin. Ayrıştırıcı veya çözücü hatası, çözümsüz tamamlanan aramadan farklıdır. Basit bir koşulla başlayın, sonra girdi sorununu bulmak için kuralları ve seçenekleri birer birer ekleyin.',
              'Cihaz zorlanıyorsa daha kısa süre, daha az varyant veya daha az bellekle başlayın. Bkz. [motor ayarları ve çıktısı](/docs/engines).'
            ]
          }
        ]
      },
      'popeye-import-problems': {
        title: 'Popeye dosyası yüklenmiyor veya çözülmüyor',
        body: [
          {
            bullets: [
              'Dosyanın eksiksiz problem blokları içerdiğini ve en fazla 1 MB olduğunu kontrol edin. Çok problemli dosyada geçerli kompozisyon düzenleyicinin gösteremediği taşlar kullanıyorsa başka bir kayıt seçin.',
              'Önizlenebilen diyagramda desteklenmeyen çözücü komutları veya geçersiz parametreler bulunabilir. Belirsiz önekler yerine koşulun veya seçeneğin tam adını yazın. Popeye taşlarında at için `S`, Nightrider için `N` olduğunu kontrol edin.',
              '**Problem** formu **Tahtaya uygula** düğmesine basana kadar tahtayı değiştirmez. Motorun hareket kuralları için görsel sembolü döndürmek yerine adlandırılmış taş seçin.'
            ]
          }
        ]
      },
      'clipboard-and-downloads': {
        title: 'Pano, indirme veya klasör engelleniyor',
        body: [
          {
            bullets: [
              'Pano düğmesi okuyamıyorsa metni doğrudan [[Ctrl]]/[[Cmd]] + [[V]] ile yapıştırın. Görüntü kopyalanamıyorsa PNG indirin; paylaşmak için penceredeki bağlantıyı seçip kopyalayın.',
              'Tarayıcı birden çok otomatik indirmeyi engelliyorsa **ZIP indir** seçin. Klasör erişimi yoksa ZIP kullanın ve istediğiniz yere çıkarın.',
              'Basılı tahta yanlış boyuttaysa yazdırma penceresinde sayfaya sığdırmayı kapatın ve genişliği düzen aracında doğrulayın. SVG için fiziksel genişliği o araçta ayarlayın.'
            ]
          }
        ]
      },
      'latex-compile-errors': {
        title: 'LaTeX çıktısı tahtayı atlıyor veya derlenmiyor',
        body: [
          {
            bullets: [
              'Atlanan diyagramlar listesinde geçersiz yazımı kontrol edin. Fantezi konumlar için **Problem diyagramı** seçin; adlandırılmış veya özel sembolün birebir çizimi önemliyse görüntü dışa aktarmayı kullanın.',
              '**Belge** çıktısını doğrudan derleyin. **Parça** veya **Şekil** çıktısını var olan belgeye ekleyin ve gereken paketleri onun önsöz bölümüne (preamble) yazın.',
              'Paket eksikse Dışa aktarma sekmesindeki kurulum komutunu kullanın. Tahtalar sütunlara sığmıyorsa tahta boyutunu veya sütun sayısını azaltın ya da basılabilir genişliği artırın.'
            ]
          }
        ]
      },
      'missing-work': {
        title: 'Konumlar, projeler veya tercihler kayıp',
        body: [
          {
            bullets: [
              'Kullandığınız tarayıcı profilini ve site adresini kontrol edin. Hesapla eşitlenen geçmiş için hesabı kontrol edin. Konumun kaybolduğuna karar vermeden önce Geçmiş’te süzgeçleri temizleyin, **Favoriler** ve **Arşiv** listelerine bakın.',
              'Kayıtlı projeye dönmek için LaTeX Stüdyosu’nda **Projeler → Kayıtlı projeler** açın veya projeyi JSON dosyasından geri yükleyin. Tarayıcı verilerini temizlemeden önce projeleri ayrıca dışa aktarın.',
              'Geçmiş eşitleme çakışmasında ilgili kartın **Çakışma** rozetini açın. İkisi de işe yarıyorsa iki konumu da saklayın. Bkz. [yedekleme ve kurtarma seçenekleri](/docs/settings).'
            ]
          }
        ]
      }
    }
  }
};
