import type { Handbook } from '@/views/docs/handbook';

import {
  EN_PASSANT_POSITION,
  FAIRY_POSITION,
  POPEYE_INPUT,
  START_POSITION
} from './examples';

export const handbook: Handbook = {
  page: {
    title: 'ChessViewer bələdçisi',
    content: 'Sənədlər',
    chapters: 'Bələdçinin fəsilləri',
    sequence: 'Səhifə ardıcıllığı',
    previous: 'Əvvəlki fəsil',
    next: 'Növbəti fəsil',
    readGuide: 'Redaktor bələdçisini oxu',
    openEditor: 'Redaktoru aç',
    groups: {
      start: 'Başlanğıc',
      compose: 'Tərtib və nəşr',
      manage: 'İşlərinizi idarə edin',
      reference: 'Məlumat'
    },
    search: {
      region: 'Bələdçidə axtarış',
      field: 'Sənədlərdə axtar',
      hint: 'Bələdçidə axtar…',
      clear: 'Axtarışı təmizlə',
      none: 'Heç nə tapılmadı. “rokirovka”, “əkiz” və ya “DPI” kimi bir söz yoxlayın.',
      matches: 'Uyğun mövzular: {count}'
    }
  },
  overview: {
    title: 'Ümumi baxış',
    intro:
      'ChessViewer şahmat mövqelərini nəşr keyfiyyətli diaqramlara çevirir. Klassik şahmatı, fairy kompozisiyalarını, kitab və bülletenlər üçün LaTeX çıxışını əhatə edir. Proqram quraşdırmadan və hesab açmadan diaqramı düzəldə, analiz edə və export edə bilərsiniz.',
    topics: {
      'first-diagram': {
        title: 'İlk diaqramınız',
        body: [
          {
            steps: [
              '[Standart](/) səhifəsini açın. Mövqeni **FEN notasiyası** sahəsinə yapışdırın və ya fiqur seçib xanaya qoyun. Əlinizdə yalnız diaqramın şəkli varsa, mövqeni palitradan yenidən qurun.',
              '**Mövqe təfərrüatları** pəncərəsində gediş növbəsini və xüsusi gediş hüquqlarını təyin edin. Lazım olsa lövhəni çevirin, işləyərkən Lövhə alətləri ilə xanaları işarələyin və ox çəkin.',
              'Mövqe linki üçün **Paylaş**, sürətli PNG üçün **Kopyala**, çap ölçüsü, lövhə görünüşü və fayl formatları üçün **Yüklə / Export** düyməsini seçin.',
              '**Yadda saxla** düyməsi mövqeni Tarixçədə seçilmişlərə, **Əlavə et** düyməsi isə toplu siyahıya əlavə edir. Müəllif məlumatı və həlləri olan nəşr üçün LaTeX layihəsi başladın.'
            ]
          }
        ]
      },
      workspaces: {
        title: 'İş sahələri',
        body: [
          {
            head: ['Səhifə', 'Nə qurursunuz', 'Nə alırsınız'],
            rows: [
              [
                '[Standart](/)',
                'FEN-dən və ya əl ilə qurulan klassik mövqelər',
                'PNG, JPEG, SVG, paylaşım linki'
              ],
              [
                '[Fairy şahmat studiyası](/fairy-chess)',
                'Neytral və döndərilmiş simvollar, 162 adlı fiqur, Popeye-ın bütün şərt və seçimləri, Popeye ilə həll',
                'İzahlı PNG, JPEG, SVG, Popeye .inp, Olive .olv'
              ],
              [
                '[LaTeX](/latex)',
                'Müəllif məlumatı, tapşırıq və həllərlə 100-ə qədər diaqram',
                'skak, chessboard və ya diagram üçün .tex'
              ],
              [
                '[Şahmat diaqramının exportu](/export)',
                'İstədiyiniz görünüşdə, çapa hazır bir şahmat diaqramı',
                'PNG, JPEG, SVG'
              ],
              [
                '[Toplu FEN exportu](/advanced-fen)',
                'Ortaq və ya ayrı görünüşlə 10-a qədər mövqe',
                'Şəkillərin ZIP faylı, LaTeX-ə ötürmə'
              ]
            ]
          }
        ]
      },
      'choose-a-workflow': {
        title: 'Uyğun çıxışı seçin',
        body: [
          {
            bullets: [
              '**Gedişi öyrənmək:** [Kompüter analizi](/docs/engines) panelini açın və Stockfish gediş ağacını PGN kimi saxlayın.',
              '**Kompozisiyanı həlledici proqrama göndərmək:** Popeye qaydalarını və müəllif məlumatını olduğu kimi qorumaq üçün **Yadda saxla** düyməsində Popeye `.inp` və ya Olive `.olv` formatını seçin.',
              '**Diaqram və ya iş vərəqi çap etmək:** fayl üçün şəkil exportundan, imzalı və redaktə olunan sənəd üçün LaTeX Studio-dan istifadə edin.',
              '**İşi başqa brauzerə köçürmək:** Tarixçənin və ya Ayarların JSON ehtiyat nüsxəsini export edin, hər LaTeX layihəsini ayrıca saxlayın.'
            ]
          }
        ]
      },
      'how-your-work-is-stored': {
        title: 'İşləriniz necə saxlanılır',
        body: [
          'Redaktordakı iş, ayarlar və aktiv layihələr bu brauzerdə saxlanılır. Tarixçə, yadda qalan analizlər və LaTeX layihə kitabxanası da brauzer yaddaşındadır. Brauzer profilini dəyişmək, gizli pəncərə, yaddaş limiti və ya brauzer məlumatının silinməsi lokal işi əlçatmaz edə bilər. Lazımlı işlərin ayrıca ehtiyat nüsxəsini saxlayın.',
          '**İstəyə bağlı hesab** tarixçəni və dəstəklənən ayarları sinxronlayır. Mühərrik analizi və şəkil hazırlama bu cihazda işləyir. Baza axtarışı klassik mövqeni seçilmiş xidmətə yalnız siz istəyəndə göndərir. Paylaşılan linki alan şəxs içindəki mövqeni görə bilir. Nəyin köçürüldüyü [Hesab və sinxronizasiya](/docs/settings) bölməsindədir.'
        ]
      },
      'supported-browsers': {
        title: 'Dəstəklənən brauzerlər',
        body: [
          'ChessViewer yeni masaüstü və mobil brauzerlər üçün hazırlanıb. Bəzi imkanlar brauzerdən asılıdır: qovluq seçimi, mübadilə buferi icazəsi və çoxaxınlı Stockfish fərqlənə bilər. Sürüşdürməyə alternativlər [Klaviatura və toxunuş](/docs/shortcuts) fəslindədir.'
        ]
      },
      'limits-to-know': {
        title: 'Bilməli olduğunuz məhdudiyyətlər',
        body: [
          'Redaktorlarda fiqurları sərbəst qoya bilərsiniz. Stockfish və Popeye təyin etdiyiniz vaxt və yaddaş daxilində axtarır; dayandırılmış və ya məhdudlaşdırılmış axtarış natamam kimi işarələnir. Adlı fiqura bağlı olmayan döndərilmiş simvolun gediş qaydası yoxdur, ona görə Popeye onunla həll edə bilmir.'
        ]
      }
    }
  },
  editor: {
    title: 'Standart redaktor',
    intro:
      '[Standart](/) səhifəsi istənilən şahmat mövqeyini diaqrama çevirir. Mövqeni qurun, lövhənin görünüşünü seçin, sonra kopyalayın, paylaşın və ya export edin.',
    topics: {
      'set-up-a-position': {
        title: 'Mövqenin qurulması',
        body: [
          {
            steps: [
              '**FEN yapışdırın**: FEN sahəsinə daxil edin. FEN düzgün olan kimi lövhə yenilənir, əks halda səhvin nə olduğu yazılır.',
              '**Fiqurları sürüşdürün**: ağ və qara fiqurları palitradan lövhəyə çəkin və ya fiquru, sonra xananı klikləyin. Fiqurları silmək üçün Lövhə alətlərində **Sil** alətindən istifadə edin.',
              '**Klaviaturadan istifadə edin**: lövhəyə fokuslanın, ox düymələri ilə hərəkət edin, fiquru götürmək və qoymaq üçün [[Enter]] və ya [[Space]], silmək üçün [[Delete]] basın.'
            ]
          }
        ]
      },
      'fen-toolbar': {
        title: 'FEN alətləri',
        body: [
          {
            bullets: [
              '**Yapışdır** mübadilə buferindəki FEN-i oxuyur.',
              '**Əlavə et** mövqeni [Genişləndirilmiş](/advanced-fen) səhifəsindəki toplu siyahıya əlavə edir və yaşıl olur. Mövqeni geri çıxarmaq üçün yenidən basın.',
              '**Yadda saxla** mövqeni seçilmişlərinizdə saxlayır.',
              '**Sıfırla** başlanğıc mövqeni yükləyir, **Təmizlə** lövhəni boşaldır.'
            ]
          }
        ]
      },
      'board-actions': {
        title: 'Lövhə əməliyyatları',
        body: [
          {
            bullets: [
              '**Geri al** və **Yenidən et** dəyişiklikləriniz arasında addımlayır: [[Ctrl]] + [[Z]] və [[Ctrl]] + [[Y]].',
              '**Çevir** lövhəni qaralar aşağıda olacaq şəkildə döndərir: [[F]].',
              '**Mövqe təfərrüatları** gediş növbəsini, rokirovka hüquqlarını və en passant xanasını təyin edir. Geri al əvvəlki ayarları bərpa edir.',
              '**Kopyala** lövhənin PNG şəklini mübadilə buferinə qoyur.',
              '**Paylaş** linki və mövqenin yazılışını göstərir. Qarşı tərəf mövqeni uyğun redaktorda açır; lövhə görünüşü, cızıqlar, tarixçə və mühərrik vəziyyəti ötürülmür.',
              '**Yüklə** bütün format və ölçü seçimləri olan export səhifəsini açır.',
              'Redaktorda koordinatlar və çərçivə həmişə görünür. Export olunan diaqramı dəyişmək üçün export səhifəsindəki **Koordinatları göstər** və **Lövhə çərçivəsi** seçimlərindən istifadə edin.'
            ]
          }
        ]
      },
      'board-annotations': {
        title: 'İşarələr, oxlar və fiqur sayğacı',
        body: [
          {
            bullets: [
              '**Sil** kliklədiyiniz xanadakı fiquru silir. **İşarələ** xananı işarələyir və ya işarəni götürür. **Ox** rejimində başlanğıcdan sona sürüşdürün və ya iki xananı ardıcıl seçin. Oxu silmək üçün həmin xanaları yenidən seçin. Aləti dəyişmədən sağ düymə ilə sürüşdürərək də ox çəkə bilərsiniz.',
              '**İşarələri sil** bütün işarə və oxları silir. Mövqe yazısı, paylaşım linki və **Şəkli kopyala** bu işarələri daşımır. Export səhifəsi isə daşıyır: onları PNG, JPEG və SVG-də çap etmək üçün **Oxlar və işarələr** seçimini açıq saxlayın. LaTeX üçün LaTeX Studio-da “İşarəli lövhə” tərtibatından istifadə edin.',
              'Lövhə alətlərindəki sayğac ağ + qara, varsa sonra neytral fiqurların sayını göstərir. Diaqramı məsələnin çapdakı fiqur sayı ilə tutuşdurmaq üçün faydalıdır.'
            ]
          }
        ]
      },
      'position-actions': {
        title: 'Güzgü, döndərmə, sürüşdürmə və rənglərin çevrilməsi',
        body: [
          {
            head: ['Alət', 'Mövqeyə təsiri'],
            rows: [
              [
                'Güzgü',
                'Sol–sağ, yuxarı–aşağı və ya diaqonallardan biri üzrə (a8–h1, a1–h8) güzgü əksini alır.'
              ],
              [
                'Döndər',
                'Fiqurları lövhədə 90° sola, 180° və ya 90° sağa döndərir.'
              ],
              [
                'Sürüşdür',
                'Mövqeni ağların baxışından səkkiz istiqamətdən birinə bir xana sürüşdürür. Fiqur və ya işarə lövhədən çıxacaqsa, həmin istiqamət bağlı olur.'
              ],
              [
                'Rənglər → Yerində dəyiş',
                'Ağ və qaraları öz xanalarında dəyişir; neytral fiqurların rəngi qalır.'
              ],
              [
                'Rənglər → Tərəfləri çevir',
                'Üfüqiləri əks etdirib rəngləri dəyişir: a1-dəki ağ fiqur a8-də qara olur. Gediş növbəsi də dəyişir.'
              ],
              [
                'Çevir',
                'Aşağıda hansı tərəfin göründüyünü dəyişir. Mövqe və xana adları eyni qalır.'
              ]
            ]
          },
          'Mövqe çevrilmələri geri alına bilən redaktələrdir. Onlar rokirovka və en passant hüquqlarını silir; çevrilmiş lövhəni analiz etməzdən əvvəl **Mövqe təfərrüatları** pəncərəsini yoxlayın. Kompozisiyada xanalara istinad edən şərt parametrləri və ya əkizlər varsa, hər çevrilmədən sonra mətnə baxın.'
        ]
      },
      'free-editing-and-legal-moves': {
        title: 'Sərbəst redaktə və qaydalı gedişlər',
        body: [
          'Lövhə əvvəlcədən diaqram qurmaq üçündür; oyunda mümkün olmayan aralıq mövqelər də qurula bilər. Növbə ilə oynanan qaydalı klassik gedişlər gediş kimi yazılır. Sərbəst rejimdə növbədənkənar və ya qaydasız dəyişiklik gediş sayılmadan diaqramı dəyişir.',
          '**Şahmat qaydalarına əməl et** Standart redaktoru yalnız qaydalı gedişlərlə məhdudlaşdırır və seçilmiş fiqurun gedə biləcəyi xanaları göstərir. Eyni seçim redaktorda lövhənin yanında, Kompüter analizi açıq olanda isə **Mühərrik ayarları** bölməsində var. Sərbəst redaktə üçün onu söndürün. Bunun Popeye-da necə işlədiyi [Popeye davamları](/docs/engines) bölməsindədir.'
        ]
      },
      'keyboard-editing': {
        title: 'Klaviatura ilə redaktə',
        body: [
          {
            bullets: [
              '[[1]]–[[6]]: şah, vəzir, top, fil, at, piyada. Seçilmiş rəng saxlanılır.',
              'Fairy: [[7]] dairə, [[8]] xaç, [[9]] kvadrat, [[0]] üçbucaq.',
              '[[C]] ağ/qara arasında (Fairy-də neytral da daxil) keçir. [[Shift]] + [[C]] tərsinə keçir.',
              'Fairy simvolları: [[R]] saat əqrəbi istiqamətində, [[Shift]] + [[R]] əksinə döndərir. Adlı fiqurlar rəng dəyişəndə öz adını saxlayır.',
              'Seçim lövhəni fokusa gətirir. Qoymaq üçün ox düymələri və [[Enter]], silmək üçün [[Delete]], ləğv etmək üçün [[Escape]] işlədin. Qısayollar mətn sahələrinə və açıq menyulara toxunmur.'
            ]
          }
        ]
      },
      'open-a-position-from-a-link': {
        title: 'Mövqeni linkdən açmaq',
        body: [
          '`#position=` ifadəsindən sonra URL-kodlanmış FEN yazın, redaktor onu birbaşa açır, məsələn `chessvision.org/#position=…`. Paylaşım və Tarixçə bu formadan istifadə edir. Brauzerlər bu hissəni HTTP sorğusunda göndərmir. Tam URL verdiyiniz hər kəs kodlanmış mövqeni oxuya bilər.'
        ]
      },
      'embed-a-board': {
        title: 'Lövhəni sayta yerləşdirmək',
        body: [
          '[Standart](/) redaktorunda və ya [Fairy şahmat studiyasında](/fairy-chess) **Paylaş** düyməsini basın və **Sayta yerləşdir** bölməsində 320, 480 və ya 640 px seçin. **Kodu kopyala** sizə bloqun və ya dərs səhifəsinin HTML-inə yapışdırmaq üçün `<iframe>` verir.',
          'Lövhədə kodu kopyaladığınız andakı mövqe, istiqamət, xana rəngləri və fiqur dəsti qalır. Sonra dəyişmək üçün yeni kod kopyalayın. Oxucular fiqurları tərpədə bilmir; klik mövqeni redaktorda açır.',
          'Ünvanı əl ilə də yazmaq olar: `chessvision.org/embed?fen=…`, Popeye məsələsi üçün isə `?popeye=…`. Əlavə hissələr: `orientation` (`white` və ya `black`), `light` və `dark` (`#` işarəsiz altı onaltılıq rəqəm) və `pieces` (məsələn, `cburnett` fiqur dəsti). Səhv dəyər yazılsa, lövhənin yerinə izah görünür. Məsələnin tapşırığı və şərtləri lövhədə görünmür, redaktorda onunla birlikdə açılır.',
          'Yerləşdirilən səhifə oxucunun hesabını, tarixçəsini və ayarlarını oxumur.'
        ]
      },
      'database-search': {
        title: 'Bazada axtarış',
        body: [
          'Lövhənin altındakı **Axtar** mövqeni Lichess və ya ChessDB-də axtarır. Nəticə yeni vərəqdə açıla bilər. PDB və YACPDB üçün **Aç** əl ilə axtarış üçün həmin saytı açır; tələb olunarsa, orada daxil olun. Avtomatik axtarış FEN-i yalnız sizin istəyinizlə göndərir və Cloudflare Turnstile yoxlaması istəyə bilər. Fairy mövqe bu paneldən göndərilə bilməz.'
        ]
      }
    }
  },
  engines: {
    title: 'Kompüter analizi',
    intro:
      'Analizi lövhənin yanındakı kompüter ikonu ilə açın. Mühərriklər brauzerinizdə işləyir; mövqelər analiz serverinə göndərilmir. Axtarışı paneldəki açarla dayandırın və ya davam etdirin. Nəticələr cihazınızda saxlanılır, səhifə yenilənsə və ya vərəq bağlansa belə itmir.',
    topics: {
      'standard-chess-stockfish': {
        title: 'Klassik şahmat · Stockfish',
        body: [
          {
            bullets: [
              '**Mühərrik ayarları** bölməsində Stockfish 18 və ya 19 Lite seçin. Qiymət ağların baxışından göstərilir. Nəticələr gəldikcə dərinlik və namizəd variantlar görünür.',
              'Axtarış vaxtını, yaddaşı, axınları və variant sayını təyin edin. Axınlar üçün “cross-origin isolated” səhifə lazımdır; mümkün olmasa, təkaxınlı versiya işləyir.',
              'Mövqeyə əvvəlcədən baxmaq üçün kursoru gedişin üzərinə gətirin. Lövhədə oynamaq üçün gedişi seçin. Hədəf ikonu Stockfish-dən rəqibin hədəsini araşdırmasını istəyir. Namizəd variantları açıb sonrakı gedişləri görmək olar.'
            ]
          }
        ]
      },
      'fairy-chess-popeye': {
        title: 'Fairy şahmat · Popeye',
        body: [
          {
            bullets: [
              '[Fairy şahmat studiyası](/fairy-chess) **Məsələ** vərəqindəki tapşırıq, şərt və seçimləri Popeye 4.103 ilə həll edir. Nəticə həllərin sayıdır, Stockfish qiyməti deyil.',
              'Axtarış vaxtını, yaddaşı, görünən həllərin sayını (1–5), hədələri və müdafiə variantlarını təyin edin. Qalan həlləri siyahının altındakı oxlarla vərəqləyin. Gedişlərə baxmaq üçün həlli açın; kiçik lövhədə görmək üçün kursoru gətirin, əsas lövhədə göstərmək üçün gedişi seçin.',
              'Adlı fairy fiqurlar və şərtlər Popeye yazılışı və qaydaları ilə işləyir. Adsız simvolu sadəcə döndərmək onun gedişini müəyyən etmir. Vaxtı məhdud axtarış həllərin yalnız bir hissəsini göstərə bilər.'
            ]
          }
        ]
      },
      'settings-reference': {
        title: 'Mühərrik ayarları və ilkin qiymətlər',
        body: [
          {
            head: ['Ayar', 'Stockfish', 'Popeye'],
            rows: [
              [
                'Axtarış vaxtı',
                '5 saniyədən 10 dəqiqəyə qədər; ilkin 10 saniyə.',
                'Eyni seçimlər; ilkin 30 saniyə.'
              ],
              [
                'Yaddaş',
                '16, 32, 64, 128 və ya 256 MB heş; ilkin qiymət cihazdan asılıdır.',
                '16, 32, 64 və ya 128 MB; ilkin 32 MB.'
              ],
              [
                'Nəticələr',
                '1–3 namizəd variant; ilkin 3.',
                'Hər əkizin bütün həlləri, say məhdudiyyəti olmadan. Hədələr və müdafiə variantları ilkin olaraq açıqdır.'
              ],
              [
                'Axınlar',
                'İzolyasiya olunmuş səhifədə ən çox səkkiz və ya cihazın nüvələri qədər; əks halda bir axın.',
                'Axın sayı seçilmir.'
              ],
              [
                'Model',
                'İlkin model 18 Lite-dir; 19 Lite də var.',
                'Popeye 4.103.'
              ]
            ]
          },
          'Mövqe üzərində işləyərkən qısa axtarış və az variant seçin. Daha tam axtarış üçün vaxtı artırın; əlavə vaxt məhdud nəticəni tamlıq sübutuna çevirmir.'
        ]
      },
      'search-lifecycle': {
        title: 'Analizi dayandırmaq, yenidən açmaq və təkrar istifadə',
        body: [
          {
            bullets: [
              'İlk istifadədə mühərrik axtarışdan əvvəl yüklənir. Açar və ya panelin bağlanması hesablamanı dayandırır və son nəticələri saxlayır. Yenidən açanda yarımçıq analiz əvvəlki nəticə görünə-görünə davam edir.',
              'Nəticələr onları yaradan mövqe və ayarlara aiddir. Hər hansı birini dəyişmək yeni axtarış başlada bilər. Tamamlanmış sorğuya qayıdanda nəticə təkrar istifadə oluna bilər; başqa mövqe heç vaxt əvvəlki mövqenin qiymətini götürmür.',
              'Bu cihazda hər mühərrik üçün 80-ə qədər mövqe saxlanılır. Gediş ağacı hər redaktor üçün ayrıca saxlanılır və FEN tarixçəsindən fərqlidir. Ən çox 1000 mövqe saxlayır, sonra əvvəlcə ən köhnə yan variantları silir. Yadda qalan qiymətləri [Ayarlar → Məlumatların idarəsi](/settings?tab=data) bölməsində silin.'
            ]
          }
        ]
      },
      'move-tree': {
        title: 'Gediş ağacı, budaqlar və işarələr',
        body: [
          {
            bullets: [
              'Mühərrik gedişini klikləmək yalnız seçilən gedişə qədər olan davamı əlavə edir. Kursorla baxış lövhəni heç vaxt dəyişmir. Panel açıq olanda ağacda ilk, əvvəlki, növbəti və son düymələri ilə gəzin. “Növbəti” ilk budaqla, “Son” əsas variantla gedir.',
              'Ağacdakı gedişi sağ düymə ilə klikləyin və ya [[Shift]] + [[F10]] basın. Əvvəlki mövqedən başqa variant başladın, budağı irəli çəkin, `!`, `?`, `!!`, `??`, `!?` və ya `?!` işarəsi qoyun və ya silin.',
              'Gedişi davamları ilə birlikdə, ondan sonrakı və ya əvvəlki gedişləri silin. Sonuncu əməliyyat həmin mövqeni yeni başlanğıc edir və davamlarını saxlayır. **Son dəyişikliyi bərpa et** siz başqa gediş oynayana qədər son ağac dəyişikliyini geri qaytarır.',
              'Sərbəst qoyma, silmə və çevrilmələr mövqe redaktəsidir və nömrəli gedişlərdən ayrı göstərilir. Ağaca yalnız oynanan mühərrik davamları düşür; namizəd variantlar onu dəyişmədən yenilənə bilər.'
            ]
          }
        ]
      },
      'fairy-continuations': {
        title: 'Popeye davamları və həlletmə limitləri',
        body: [
          'Qaydalı fairy oyununda gediş seçimləri Popeye-ın yazdığı həll gedişlərindən gəlir; vurma, yenidən doğulma və digər çoxmərhələli təsirlər də daxildir. Bir neçə gedişin başlanğıc və son xanası eynidirsə, istədiyinizi pəncərədə seçin. Diaqramı sərbəst qurmaq üçün qaydaları söndürülmüş saxlayın.',
          'Əkizlərin ayrı etiketi olur. Vaxt limiti və ya yarımçıq axtarış bəzi həllərin tapılmamasına səbəb ola bilər. Axtarış 16 384 yazılmış mövqedən və ya 512 KB çıxışdan sonra da dayanır, tapılmış həllər qalır; qalanını görmək üçün tapşırığı daraldın.'
        ]
      },
      'variations-and-download': {
        title: 'Variantlar və yükləmə',
        body: [
          {
            bullets: [
              'Gedişi sağ düymə ilə klikləyib **Yeni variant xətti** seçin. Lövhə həmin gedişdən əvvəlki mövqeyə qayıdır və tarixçədə boş xətt yaranır. Doldurmaq üçün gediş oynayın və ya bağlama düyməsi ilə ləğv edin.',
              'Yükləmə ikonu analizinizi saxlayır. Stockfish variantlar, işarələr və cari mövqenin mühərrik variantları ilə başqa şahmat proqramlarının aça bildiyi PGN faylı yaradır. Popeye mövqe, tapşırıq və saxlanılmış həll çıxışı olan mətn faylı yaradır.'
            ]
          }
        ]
      },
      'engine-licenses-and-source': {
        title: 'Mühərriklərin lisenziyaları və mənbə kodu',
        body: [
          'Mühərriklərin öz lisenziyası və mənbə kodu var. [Stockfish bildirişini](/licenses/stockfish/NOTICE.txt), [Popeye bildirişini](/licenses/popeye/NOTICE.txt) və [üçüncü tərəf lisenziyalarını](/licenses/README.md) oxuyun. Popeye şərtləri tam şəkildə yayılmanı tələb edir, ona görə tam mənbə arxivi bildirişlə birlikdə verilir.'
        ]
      }
    }
  },
  'fairy-chess': {
    title: 'Fairy şahmat studiyası',
    intro:
      '[Fairy şahmat studiyası](/fairy-chess) neytral və döndərilmiş fiqurlar, Popeye kataloqundan 162 adlı fiqur, tapşırıq, şərt və seçimlərlə kompozisiya diaqramları qurur və Popeye 4.103 ilə həll edir. **Diaqram** vərəqində standart redaktorun lövhəsi, alətləri və exportu, **Məsələ** vərəqində tapşırıq, şərtlər, seçimlər və müəllif məlumatı var.',
    topics: {
      'symbols-tab': {
        title: 'Simvollar vərəqi',
        body: [
          {
            bullets: [
              'Birinci səhifədə **ağ və qara** sıralar, ikincidə **neytral** fiqurlar və **işarələr** var. Aşağıdakı nöqtələrdən, paneldə ox düymələrindən və ya telefonda sola/sağa sürüşdürmədən istifadə edin. Hər rəng sırasında altı klassik fiqur var. Neytral fiqur hər iki tərəfə aiddir və yarı ağ, yarı qara çəkilir.',
              '**Döndərmə açarı** (0°, 90°, 180°, 270°) palitradakı bütün simvolları döndərir. Ənənəyə görə tərs vəzir Grasshopper, tərs at isə Nightrider deməkdir; digər mənalar tapşırıqda və ya izahda yazılmalıdır.',
              '**İşarələr** xanaları dairə, xaç, kvadrat, üçbucaq, ulduz və ya dama ilə qeyd edir. Simvol səhifəsinin düymələri yanında ağ, qara və ya neytral seçin.',
              'Simvolu lövhəyə sürüşdürün və ya onu, sonra xananı klikləyin.'
            ]
          }
        ]
      },
      'named-pieces-tab': {
        title: 'Adlı fiqurlar vərəqi',
        body: [
          {
            bullets: [
              'Kataloqda ingiliscə Popeye təlimatındakı 162 fiqur var, altı klassik fiqur da daxildir. Onlar hərfli dairələrlə, iki sıra səhifələrlə göstərilir. Səhifələr arasında nöqtələr, oxlar və ya sürüşdürmə ilə keçin.',
              '**Ağ / Qara / Neytral** açarı qoyduğunuz fiqurların rəngini təyin edir.',
              'Ailə filtri kataloqu sıçrayanlar, sürüşənlər, üstdən tullananlar və digər qruplara ayırır. Qruplar rahat baxış üçün ChessViewer-in öz bölgüsüdür.',
              '**Axtar** fiqurun adına və ya Popeye koduna görə tapır, məsələn Grasshopper üçün `G`, Nightrider üçün `N`.',
              '**Atributlar** Popeye-ın 20 atributundan istənilənini açır: Royal, Chameleon, Kamikaze, Paralysing və s. Atribut açıq olanda qoyulan fiqurlar onu daşıyır.',
              'Ənənəvi diaqram işarəsi olan fiqurlar onunla çəkilir; qalanları hərf kodu ilə görünür və çap olunan izahda açıqlanır. Eyni işarəni bölüşən iki fiqur tarixçədə, geri almada və exportda fərqli qalır.'
            ]
          }
        ]
      },
      'fairy-fen': {
        title: 'Fairy FEN',
        body: [
          'FEN sahəsi Joost de Heer-in təyin etdiyi Fairy FEN-i qəbul edir: `-` prefiksi neytral fiquru bildirir, `*1`, `*2`, `*3` fiquru saat əqrəbi istiqamətində 90°, 180°, 270° döndərir. Adi FEN hərfləri öz mənasını saxlayır, yəni `N` həmişə atdır.',
          {
            head: ['Fiqur', 'Fairy FEN'],
            rows: [
              ['Ağ fil', '`B`'],
              ['Qara fil', '`b`'],
              ['Neytral fil', '`-B` və ya `-b`'],
              ['Ağ fil, 90° döndərilmiş', '`*1B`'],
              ['Qara vəzir, 270° döndərilmiş', '`*3q`'],
              ['Neytral top, 180° döndərilmiş', '`-*2R` və ya `-*2r`'],
              ['Grasshopper (tərs vəzir)', '`*2Q`'],
              ['Nightrider (tərs at)', '`*2N`']
            ]
          },
          'Diaqram üçün yalnız fiqurların düzülüşünü bildirən FEN kifayətdir. Adlı fiqurlar, atributlar və şərtlər Fairy FEN-ə daxil deyil; onlar Popeye məsələsində saxlanılır. Lövhə 8 × 8-dir.'
        ]
      },
      'problem-tab': {
        title: 'Məsələ vərəqi',
        body: [
          {
            steps: [
              '**Tapşırıq**: özünüz yazın, siyahıdan `#2`, `h#2`, `s#2`, `r#2`, `ser-h#5` və ya `h=2` kimi hazır variant seçin, yaxud Popeye SStipulation ifadəsi yazmaq üçün **Strukturlu** rejiminə keçin.',
              '**Şərtlər**: hər sətirdə bir və ya bir neçə şərt, parametrləri ilə, məsələn `Circe RexInclusive Mirror` və ya `Imitator d4`. Qısaltmalar Popeye-ın öz qaydalarına uyğundur. Axtarış sahəsi 242 Popeye şərtinin hamısını parametr yazılışı ilə əhatə edir. Hər şərti ayrıca düzəltmək və ya silmək olar.',
              '**Seçimlər**: `SetPlay`, `Try` və ya `WhiteToPlay` kimi həll seçimləri; 38 seçimin hamısında axtarış var.',
              '**Nəşr** (istəyə bağlı): müəllif, başlıq, mənbə, qeyd və əkizlər.',
              '**Lövhəyə tətbiq et** düyməsini basın. Lövhənin altındakı izahda tapşırıq, şərtlər və istifadə olunan adlı fiqurlar görünür.'
            ]
          }
        ]
      },
      'stipulations-and-parameters': {
        title: 'Tapşırıqlar, parametrlər və əkizlər',
        body: [
          {
            bullets: [
              '`#2` iki gedişə mat, `h#2` iki gedişə kooperativ mat, `s#2` iki gedişə əks mat deməkdir. `SStipulation` yazmaq üçün **Strukturlu** rejiminə keçin. Məqsəd seçicisində vurma, dövrə, isbat partiyası və A-dan B-yə kimi 23 Popeye məqsəd növünün nümunəsi var.',
              'Şərt və seçim siyahılarında böyük-kiçik hərfə baxmayan qısaltma yalnız bir ada uyğun gəldikdə işləyir; tam ad üstündür. `madr` Madrasi deməkdir; `Circ` birmənalı deyil. Bir neçə sətri və ya ətraflı parametrləri yapışdırmaq üçün axtarış sahəsinin yanındakı kod düyməsindən istifadə edin. Parametrlərin yazılışını və uyğunluğunu Popeye həll zamanı yoxlayır.',
              'Müəllif, başlıq, mənbə və qeydi **Nəşr** bölməsində yazın. Hər sətirdə bir əkiz yazın və ya şablondan başlayın. Seçicidə 13 əkiz növü və `ZeroPosition` var. Məsələni tətbiq etmək izahı yeniləyir; fairy fiqurları və ya əkizləri görmək üçün onu açın.'
            ]
          }
        ]
      },
      'popeye-files': {
        title: 'Popeye faylları',
        body: [
          '**İdxal** və **Yadda saxla** düymələri studiyanın başlığındadır. Import Popeye `.inp` və `.txt`, Olive `.olv` və `.fen` fayllarını oxuyur; saxlama formatı soruşur (Popeye `.inp` və ya Olive `.olv`) və tətbiq olunmuş məsələni yükləyir. Popeye giriş faylı belə görünür:',
          { pre: POPEYE_INPUT },
          {
            bullets: [
              'Fiqurlar, Forsyth düzülüşü, tapşırıq, şərtlər, seçimlər, müəlliflik, qeydlər və əkizlər qorunur. Popeye yazılışında `S` at, `N` isə Nightrider deməkdir.',
              'İngilis, alman və ya fransız dilində bir 8 × 8 məsələ lövhədə açılır. Alman və fransız məsələləri öz dilini saxlayır: redaktə və **Yadda saxla** onları həmin dildə yazır, Popeye isə öz cədvəlləri ilə edilən ingiliscə tərcüməni həll edir.',
              'Bir neçə məsələ olan fayl kolleksiya kimi açılır: vərəqlərin üstündəki zolaqda hər məsələ müəllifi və tapşırığı ilə sıralanır, əvvəlki və növbəti düymələri var. Tam görünməz fiqurların xanası yoxdur, ona görə onların sayı qeyd kimi saxlanır, **Məsələ** bölməsində dəyişdirilir və Popeye-ə verilir. Oxuna bilməyən məsələ siyahıda **Göstərilə bilmir** qeydi ilə qalır.',
              'Əkizləri Popeye həll edir; hər əkizin ilk həllində etiketi görünür, məsələn `b) wQd1-->c1`.'
            ]
          }
        ]
      },
      'composition-round-trip': {
        title: 'Kompozisiyadan fayla və geriyə',
        body: [
          {
            steps: [
              'Mövqeni import edin və ya qaydalar üçün lazım olan adlı fiqur və atributları qoyun. Palitradakı dəyişiklik ondan sonra qoyulan fiqurlara aiddir; lövhədəkilər öz kimliyini saxlayır.',
              'Məsələ vərəqini doldurun, sonra **Lövhəyə tətbiq et** düyməsini basın. Tətbiq olunmuş məsələni həll etmək və variantlara baxmaq üçün analizi açın.',
              'Köçürülə bilən fayl üçün **Yadda saxla** düyməsindən istifadə edin: Popeye üçün `.inp`, Olive üçün `.olv`. İdxal edilmiş Olive məsələsi eyni mövqe, tapşırıq, seçimlər və əkizlərlə yenidən `.olv` kimi saxlananda həlli və açar sözləri qorunur, səhifə yeniləndikdən sonra da. İşarələnmiş xanalar, oxlar və döndərilmiş simvollar hər iki formatda saxlanır. Import 1 MB-a qədər işləyir. Kolleksiyada məsələni seçici və ya əvvəlki/növbəti oxları ilə dəyişin; saxlama lövhədəki məsələni export edir.',
              'Görünüş üçün şəkil, orijinal qaydalar üçün `.inp` faylı istifadə edin. Nəşr edərkən çap olunan fiqur sayını, şərtləri, müəllif məlumatını və izahı həlledicinin nəticəsindən ayrıca yoxlayın.'
            ]
          }
        ]
      },
      'export-sharing-and-latex': {
        title: 'Export, paylaşım və LaTeX',
        body: [
          {
            bullets: [
              'PNG, JPEG və SVG exportuna izah, şərtlər və müəllif məlumatı daxildir. SVG mənbə yazılışını da saxlayır. Çap olunan məsələ təfərrüatlarını Export ayarlarında söndürə bilərsiniz.',
              'Paylaşım linkləri mövqeni ünvanın `#` işarəsindən sonrakı hissəsində saxlayır; brauzerlər onu heç vaxt serverə göndərmir.',
              '[LaTeX studiyası](/latex) fairy mövqelər üçün neytral və döndərilmiş fiqurları dəstəkləyən `diagram` paketindən istifadə edir. LaTeX öz işarə uyğunluğunu işlədir və göstərə bilmədiyi simvolları buraxa və ya yaxınlaşdıra bilər; dəqiq diaqram vacibdirsə, şəkil istifadə edin.',
              'Fairy mövqelər üçün bazada axtarış bağlıdır, çünki Lichess və ChessDB yalnız klassik FEN-i başa düşür.'
            ]
          }
        ]
      },
      limits: {
        title: 'Məhdudiyyətlər',
        body: [
          'Redaktorda fiqurları sərbəst qoya bilərsiniz. Şərtlər Popeye məsələni həll edəndə işə düşür. Dəqiq gedişlər vacibdirsə, adlı fiqurdan istifadə edin. 8 × 8 lövhə dörddəbir döndərilmiş simvolları dəstəkləyir; ixtiyari bucaqlar, sərbəst mətn etiketləri və başqa lövhə ölçüləri bu redaktorda yoxdur.'
        ]
      }
    }
  },
  export: {
    title: 'Şəkil exportu',
    intro:
      'Lövhənin üstündəki yükləmə düyməsini basıb [export səhifəsini](/export) açın. Orada iki vərəq var: Lövhə görünüşü və Export ayarları.',
    topics: {
      'board-style': {
        title: 'Lövhə görünüşü',
        body: [
          {
            bullets: [
              '**Hazır temalar** 20 rəng mövzusundan ibarətdir, ağ-qara Çap mövzusu da daxildir. **Fərdi** canlı rəng seçicisi verir. Çalarını, doyğunluğunu və parlaqlığını dəyişmək üçün açıq və ya tünd xananı seçin. Cütü saxlamaq üçün son hazır rənglər səhifəsindəki əlavə xanasını basın, ad verin (10 simvola qədər) və saxlayın. Öz rəng dəstlərinizi redaktə etmək və ya silmək olar.',
              '**Ştrixli tünd xanalar** tünd xanaları çap olunan məsələ kitablarının klassik görünüşü kimi çəpinə xətlərlə çəkir.',
              '**Fiqur dəsti** 20 fiqur dizaynı arasında keçir. Seçim lövhəyə, önizləmələrə və bütün exportlara tətbiq olunur.'
            ]
          }
        ]
      },
      'appearance-and-print': {
        title: 'Koordinatlar, çərçivələr və kağızdakı ölçü',
        body: [
          {
            bullets: [
              '**Koordinatları göstər** üfüqi və şaquli etiketləri idarə edir. **Lövhə çərçivəsi** nazik konturu açıb-bağlayır. Koordinat haşiyəsi və çap olunan məsələ təfərrüatları şəklin ümumi ölçüsünü artırır; santimetr ölçüsü oyun lövhəsinə aiddir.',
              '**Oxlar və işarələr** redaktor lövhəsində işarə çəkmisinizsə görünür. Diaqramı onlarsız export etmək üçün işarəni götürün.',
              'Tək export önizləməsi lövhənin istiqamətini redaktordan götürür. Dəyişmək üçün exportu açmazdan əvvəl redaktordakı lövhəni çevirin. Xana adları eyni qalır.',
              'Popeye məsələsində yalnız lövhənin şəklini almaq üçün **Məsələnin təfərrüatlarını diaqramın altında yaz** seçimini söndürün. Alt yazıda adətən kompozisiya təfərrüatları və izah çap olunur. SVG mənbə yazılışını metaməlumatında saxlayır.',
              'PNG və JPEG çap ayırdetməsi metaməlumatını daşıyır. SVG vektor qrafikasıdır: nəşr proqramı onu başqa ölçüdə import edirsə, fiziki eni orada təyin edin.'
            ]
          }
        ]
      },
      'export-settings': {
        title: 'Export ayarları',
        body: [
          {
            steps: [
              'Bir və ya bir neçə **format** işarələyin: PNG (itkisiz, çap üçün ən yaxşısı), JPEG (daha kiçik fayl) və ya SVG (vektor, istənilən ölçüyə uyğun).',
              '**Keyfiyyəti** seçin: 1× 300 DPI, 2× 600, 3× 900, 4× 1200 DPI deməkdir. Yüksək keyfiyyət eyni lövhə enində piksel ölçüsünü artırır. SVG vektor olaraq qalır.',
              'Çapdakı **lövhə ölçüsünü** seçin: 4, 6 və ya 8 sm, yaxud 4 ilə 8 sm arasında istənilən ölçünü yazın.',
              'İstəsəniz, fayllara ad verin. Hər formata ayrı ad üçün adları vergüllə ayırın, məsələn `image1, vector1`. Boş ad `chessboard` olur.',
              'İstəsəniz, faylları bir yerdə saxlamaq üçün **Qovluq adı** seçimini açın. Chrome və Edge qovluğun harada yaradılacağını soruşur; digər brauzerlər onu ZIP arxivi kimi yükləyir. Bir neçə format və ya qovluq olduqda **ZIP yüklə** faylları bir arxivə yığır.',
              '**Yüklə** düyməsini basın. Bir format hazırlana bilməsə, qalanları yenə yüklənir və mesaj səbəbi izah edir. Toplu exportun ayrıca gedişat və dayandırma düymələri var.'
            ]
          }
        ]
      },
      'formats-and-sizes': {
        title: 'Formatlar və ölçülər',
        body: [
          {
            head: [
              'Keyfiyyət',
              'DPI',
              '4 sm lövhə',
              '6 sm lövhə',
              '8 sm lövhə'
            ],
            rows: [
              ['1×', '300', '472 px', '709 px', '945 px'],
              ['2×', '600', '945 px', '1,417 px', '1,890 px'],
              ['3×', '900', '1,417 px', '2,126 px', '2,835 px'],
              ['4×', '1,200', '1,890 px', '2,835 px', '3,780 px']
            ]
          },
          'Ölçülər yalnız lövhə üçündür; koordinatlar dar haşiyə əlavə edir. PNG və JPEG faylları öz DPI qiymətini daşıyır, ona görə mətn redaktorları və çap proqramları onları seçilmiş fiziki ölçüdə yerləşdirir. SVG fiqurların qrafikasını içində saxlayır və hər yerdə əlavə faylsız açılır. Popeye kompozisiyaları müəllif məlumatını və izahı lövhənin altında çap edə bilər.'
        ]
      },
      'file-delivery': {
        title: 'Ayrı fayllar, qovluqlar və ZIP arxivləri',
        body: [
          'Fayl adının ipucu seçilmiş formatların sırasını göstərir. Bir neçə formatda hər biri üçün həmin sıra ilə bir ad yazın və ya ilkin ad üçün boş saxlayın. Sahənin işarələdiyi simvolları silin və yükləmədən əvvəl çıxış siyahısını yoxlayın.',
          '**Qovluq adı** açıq deyilsə, **Yüklə** ayrı fayllar saxlayır. Qovluq açıqdırsa və brauzer dəstəkləyirsə, ana qovluğu seçin. Hamısını bir arxivə yığmaq üçün **ZIP yüklə** düyməsindən istifadə edin. Brauzer təkrar yükləmələri bloklayırsa, ən sadə yol ZIP-dir.'
        ]
      },
      'copy-instead-of-download': {
        title: 'Yükləmək əvəzinə kopyalamaq',
        body: [
          'Lövhənin üstündəki **Kopyala** düyməsi cari diaqramın PNG şəklini mübadilə buferinə qoyur; onu sənədə, çata və ya slayda yapışdıra bilərsiniz.'
        ]
      }
    }
  },
  batch: {
    title: 'Toplu export',
    intro:
      '[Genişləndirilmiş](/advanced-fen) səhifəsi ortaq və ya ayrı ayarlarla bir dəfəyə 10-a qədər mövqe export edir. Yalnız cari diaqramı yükləyin və ya iş vərəqi, məqalə, yaxud kurs üçün hamısını ZIP-ə yığın.',
    topics: {
      'add-positions': {
        title: 'Mövqelərin əlavə edilməsi',
        body: [
          {
            bullets: [
              'Səhifəni FEN sahəsinin üstündəki **Genişləndirilmiş** ilə açın və ya cari mövqeni siyahıya göndərmək üçün FEN alətlərində **Əlavə et** düyməsini basın.',
              '**Mövqelər** vərəqində hər karta bir FEN, Fairy FEN və ya Popeye məsələsi yapışdırın. Bütün kartlar dolanda yeni boş kart yaranır, ən çox 10. Yaşıl nöqtə düzgün mövqeni bildirir; bufer ikonu karta yapışdırır, ulduz seçilmişlərə saxlayır.',
              'Hər kart öz formatını göstərir, Popeye kartı isə tapşırığı, şərtləri, fiqurları və əkizləri ümumiləşdirir. Popeye məsələsi tam eni tutur və sətir bölgüsünü saxlayır.',
              '**İdxal** `.inp`, `.txt` və ya `.fen` faylı oxuyur. **Hamısını sil** siyahını boşaltmazdan əvvəl bir daha basmağınızı istəyir.'
            ]
          }
        ]
      },
      'import-and-validation': {
        title: 'Toplu import, təkrarların yoxlanması və yanlış mövqelər',
        body: [
          {
            bullets: [
              '1 MB-a qədər fayl import edin: hər sətirdə bir FEN və ya Fairy FEN, yaxud tam Popeye məsələ blokları. Siyahı 10 mövqelik limitə qədər yeni düzgün mövqeləri əlavə edir və ötürülənləri bildirir.',
              'Yanlış kartlar düzəldə bilməyiniz üçün siyahıda qala bilər, amma önizləmə və export yalnız düzgün mövqelərlə işləyir. LaTeX-ə ötürmə də düzgün mövqeləri götürür.',
              'Kartı silmək onu yalnız bu siyahıdan çıxarır. Ulduzlanmış mövqeni Tarixçədə ayrıca idarə etmək olar.'
            ]
          }
        ]
      },
      'preview-and-export': {
        title: 'Önizləmə və export',
        body: [
          {
            steps: [
              '**Önizləmə / Export** → **Lövhə görünüşü və önizləmə** açın. Oynadıcı bütün mövqeləri avtomatik və ya oxlarla göstərir, beləcə yükləmədən əvvəl siyahını yoxlayırsınız.',
              'Ekrandakı mövqe üçün rəng dəstini, ştrixli tünd xanaları və fiqur dəstini seçin. Hər mövqenin öz görünüşü ola bilər; **Bütün mövqelərə tətbiq et** cari rəngləri, fiqurları, koordinatları, çərçivəni, istiqaməti və export ayarlarını hamısına köçürür.',
              '**Export ayarları** vərəqində formatları, keyfiyyəti və lövhə ölçüsünü tək export səhifəsindəki kimi seçin, sonra ZIP yükləyin. Bir fayl hazırlana bilməsə, ZIP-də qalan fayllar yenə olur və mesaj çatışmayanı göstərir.'
            ]
          }
        ]
      },
      'playback-and-styling': {
        title: 'Oynatma, mövqeyə görə ayarlar və ortaq görünüş',
        body: [
          'Gözləmədən baxmaq üçün “Əvvəlki” və ya “Növbəti”, avtomatik keçid üçün “Oynat” düyməsindən istifadə edin. Aralığı oynatma zolağındakı saniyə ilə dəyişin. Önizləmə lövhəsini redaktə etmək olar; bu, siyahıdakı seçilmiş mövqeni yeniləyir.',
          '**Bütün mövqelərə tətbiq et** söndürülübsə, dəyişikliklər baxdığınız mövqeyə aid olur. Cari ayarları bütün siyahıda işlətmək üçün onu açın, sonra ayrıca bəzədiyiniz diaqramları yenidən yoxlayın. Cari diaqram mövqe sayğacında göstərilir.'
        ]
      },
      'smart-file-naming': {
        title: 'Ağıllı adlandırma, cari və ZIP yükləmə',
        body: [
          {
            bullets: [
              '`Tactic` yazsanız, siyahı sırası ilə `Tactic-1`, `Tactic-2` və s. alınır.',
              '`Sicilian[1-4], Trap[5-6]` yazsanız, birinci qrup `Sicilian-1` ilə `Sicilian-4` arası, ikinci qrup `Trap-1`-dən nömrələnir. Forma cari diaqramın adını əvvəlcədən göstərir.',
              '**Cari mövqeni yüklə** yalnız önizləmədəki mövqeni seçilmiş formatlarda export edir. **ZIP yüklə** bütün düzgün mövqeləri yığır. Bir neçə format seçilibsə, hər mövqedən bir neçə fayl alınır.'
            ]
          }
        ]
      },
      'send-the-batch-to-latex': {
        title: 'Siyahını LaTeX-ə göndərmək',
        body: [
          'Önizləmənin altındakı **Hamısını LaTeX Studio-da aç** bütün düzgün mövqeləri LaTeX Studio-ya ötürür. Layihədə yalnız toxunulmamış başlanğıc mövqe varsa, o əvəzlənir; əks halda mövqelər sona əlavə olunur və təkrarlar ötürülür.'
        ]
      }
    }
  },
  latex: {
    title: 'LaTeX studiyası',
    intro:
      '[LaTeX studiyası](/latex) 100-ə qədər mövqeni kitab, bülleten və məsələ topluları üçün LaTeX-ə çevirir. Kodu brauzerinizdə yazır; siz onu pdfLaTeX və ya Overleaf ilə kompilyasiya edirsiniz.',
    topics: {
      workflow: {
        title: 'İş ardıcıllığı',
        body: [
          {
            steps: [
              '**Diaqramlar** vərəqində mövqeləri və təfərrüatlarını əlavə edin.',
              '**Sənəd** vərəqində tərtibatı, imza üslubunu, ölçünü və çıxış növünü seçin.',
              '**Export** vərəqində önizləməni yoxlayın, sonra `.tex` faylını yükləyin və ya kodu kopyalayın.',
              'Export vərəqində göstərilən əmrlərlə kompilyasiya edin.'
            ]
          }
        ]
      },
      'diagrams-tab': {
        title: 'Diaqramlar vərəqi',
        body: [
          {
            bullets: [
              'Soldakı siyahı bütün diaqramları çap sırası ilə göstərir; müəllif, tapşırıq və ya FEN üzrə axtarış var.',
              '**Əlavə et** mətndən və ya fayldan mövqe əlavə etmək üçün pəncərə açır. Oradakı **Tarixçədən** saxlanılmış mövqeləri əlavə edir.',
              'Sağdakı redaktorda FEN, bu diaqramın imza üslubu, tapşırıq, mükafat, müəllif (`Surname, First name`, bir neçəsi `;` ilə ayrılır) və mənbə yazılır. **Bütün diaqramlarda istifadə et** onları bütün diaqramlara köçürür.',
              '**Həll** bölməsində alt yazı, qeyd və həll var; həll Həllər bölməsində çap olunur.',
              '“İşarəli lövhə” tərtibatında **İşarələr** `e4 d5` kimi xanaları, dairəyə alınan xanaları və `e2-e4 g1-f3` kimi oxları qəbul edir.',
              'Redaktorun üstündəki oxlar əvvəlki və ya növbəti diaqrama keçir, onun yerini dəyişir, çoxaldır və ya silir.'
            ]
          }
        ]
      },
      'bulk-import-and-history': {
        title:
          'Mətndən, fayldan, tarixçədən və ya siyahıdan diaqram əlavə etmək',
        body: [
          {
            bullets: [
              'Bir mövqe və ya siyahı yapışdırmaq, mövqe faylı açmaq, yaxud başlanğıc mövqeni əlavə etmək üçün **Əlavə et** açın. Pəncərə neçə mövqenin tanındığını və neçəsinin sığdığını göstərir.',
              'FEN və Fairy FEN üçün hər sətirdə bir mövqe yazın, istəsəniz şaquli xətlə ayrılmış məlumatla, məsələn `4k3/8/8/8/8/8/8/4K3 w - - 0 1 | Loyd, Sam | Example | #2`.',
              'Tam Popeye bloklarını sətir bölgüsü ilə yapışdırın; müəllif, mənbə və tapşırıq varsa, imza sahələrinə oxunur. **Tarixçədən** seçicisi yazılışı təkrar yığmadan saxlanılmış mövqeləri əlavə edir.',
              'Toplu exportdakı **Hamısını LaTeX Studio-da aç** düzgün diaqramları layihəyə göndərir. Toxunulmamış başlanğıc layihə əvəzlənir; əks halda yeni mövqelər 100 diaqram limiti daxilində əlavə olunur.'
            ]
          }
        ]
      },
      'captions-and-metadata': {
        title: 'Məsələ məlumatı, partiya imzaları və həllər',
        body: [
          'Məsələ məlumatında tapşırıq, mükafat, müəllif və mənbə yazılır. Genişlənmiş sahələrdə ithaf, “əsasında”, versiya, şərtlər və əkizlər var. Partiya imzasında ağ, qara, turnir və tarix sahələri olur. Alt yazı, qeyd və həll mətni üçün **Həll** bölməsindən istifadə edin; həlləri sonda çap etmək üçün **Həllər bölməsi** seçimini açın.',
          'Hər diaqram sənədin imza üslubunu saxlaya və ya özününkünü işlədə bilər. **Bütün diaqramlarda istifadə et** düyməsini yalnız əsas diaqramın məlumatını yoxlayandan sonra basın. Diaqramların yerini irəli/geri düymələri ilə dəyişin; siyahının sırası çap sırasıdır.'
        ]
      },
      'diagram-marks': {
        title: 'Hər diaqram üçün istiqamət, işarələr, dairələr və oxlar',
        body: [
          'Dəstəklənən yerdə FEN-i dəyişmədən diaqramı çevirin. “Məsələ diaqramı” tərtibatı ağları həmişə aşağıda, koordinatsız çap edir və fiqur sayını tapşırığın yanında yazır. **İşarəli lövhə** tərtibatında işarə üçün `e4 d5` kimi xanalar, dairə üçün `f7`, ox üçün `e2-e4 g1-f3` kimi cütlər yazın. Hər növə öz rəngini verin. Redaktorun işarələdiyi xana və ya oxu exportdan əvvəl düzəldin.',
          'Sənəd lövhələri standart ağ-qara Çap görünüşündədir. Önizləmə paket işarələrini kağız vərəqdə göstərir; nəşrdən əvvəl kodu LaTeX-də işlədib son PDF-i yoxlayın.'
        ]
      },
      layouts: {
        title: 'Tərtibatlar',
        body: [
          {
            head: ['Düzülüş', 'Paket', 'Ən uyğun istifadə'],
            rows: [
              ['Klassik lövhə', '`skak`', 'Koordinatlı sadə diaqramlar.'],
              [
                'İşarəli lövhə',
                '`chessboard`',
                'Oxlar, işarələr, dairələr, koordinatlar və gediş növbəsi.'
              ],
              [
                'Məsələ diaqramı',
                '`diagram`',
                'Müəllif, mənbə, mükafat, tapşırıq və fiqur sayı ilə ştrixli məsələ kitabı lövhələri. Fairy mövqelər üçün yeganə tərtibat.'
              ]
            ]
          }
        ]
      },
      'caption-styles': {
        title: 'İmza üslubları',
        body: [
          {
            head: ['Üslub', 'Lövhənin ətrafındakı mətn'],
            rows: [
              [
                'Məsələ',
                'Yuxarıda nömrə və müəllif, sol aşağıda (ağ+qara), sağ aşağıda tapşırıq.'
              ],
              [
                'Etüd',
                'Yuxarıda nömrə və müəllif, aşağıda ortada tapşırıq və fiqur sayı.'
              ],
              [
                'Oyun',
                'Yuxarıda ağ, qara, turnir və tarix; aşağıda alt yazı və gediş növbəsi.'
              ],
              ['Sadə', 'Yalnız yuxarıda nömrə, aşağıda tapşırıq.'],
              ['Klassik', 'Hər şey lövhənin altında alt-alta.']
            ]
          },
          'Sənəd vərəqi ilkin üslubu təyin edir; hər diaqram onu dəyişə bilər.'
        ]
      },
      'document-tab': {
        title: 'Sənəd vərəqi',
        body: [
          {
            bullets: [
              '**Lövhə ölçüsü**: Çox kiçik, Kiçik, Normal və ya Böyük. **Sətirdə diaqram**: tərtibatdan asılı olaraq 1-dən 4-ə qədər. Lövhə sütundan enli olanda yoxlama xəbərdarlıq edir və sığan sütun sayını təklif edir.',
              '**Diaqramları nömrələ** No. 1, No. 2 və s. çap edir; **Həllər bölməsi** bütün həlləri sonda sıralayır. “Klassik lövhə” və “İşarəli lövhə” tərtibatları koordinatları və fiqur sayını göstərə bilər. “İşarəli lövhə”də gediş növbəsi işarəsi də var.',
              'Tam sənəd üçün: başlıq, sənədin müəllifi, kağız (A4, A5, Letter), şrift ölçüsü (10, 11, 12 pt), sinif (article, report, book) və 5–50 mm kənar boşluqlar.'
            ]
          },
          {
            head: ['Nəticə', 'Nə alırsınız'],
            rows: [
              [
                'Sənəd',
                '\\documentclass-dan \\end{document}-ə qədər tam .tex faylı. Olduğu kimi kompilyasiya olunur.'
              ],
              [
                'Parça',
                'Öz sənədinizə yapışdırmaq üçün yalnız \\usepackage sətri və diaqramlar.'
              ],
              [
                'Fiqur',
                'PDF rəsmi üçün diaqramların ölçüsünə kəsilmiş müstəqil sənəd.'
              ]
            ]
          }
        ]
      },
      'export-tab': {
        title: 'Export vərəqi',
        body: [
          {
            bullets: [
              'Sayğaclar diaqram, sətir və kilobayt sayını göstərir.',
              '**Fayl adını** yazın, sonra **Yüklə** ilə `.tex` faylını yükləyin və ya **Kopyala** ilə kodu kopyalayın.',
              '**Önizləmə** diaqramları kağız vərəqdə çəkir; **Kod** sintaksisi rənglənmiş kodu göstərir.',
              '**Quraşdır** və **Yığ** tərtibatınız və çıxışınız üçün dəqiq `tlmgr install` və `pdflatex` əmrlərini göstərir.'
            ]
          }
        ]
      },
      'compile-the-document': {
        title: 'Sənədin kompilyasiyası',
        body: [
          {
            bullets: [
              '**Heç nə quraşdırmadan**: Overleaf-də layihə yaradın, Sənəd çıxışını yapışdırıb kompilyasiya edin. Seçilmiş tərtibatın tələb etdiyi paketdən istifadə edin.',
              '**TeX Live və ya TinyTeX**: Export vərəqindəki quraşdırma əmrini, sonra `pdflatex chess-diagrams.tex` əmrini işlədin.',
              '**MiKTeX** (Windows) çatışmayan paketləri ilk istifadədə quraşdırır. **MacTeX** (macOS) onları artıq ehtiva edir.',
              'Paket yollarını `kpsewhich skak.sty chessboard.sty diagram.sty` ilə yoxlayın; hər fayl üçün yol çıxmalıdır.'
            ]
          }
        ]
      },
      projects: {
        title: 'Layihələr',
        body: [
          {
            bullets: [
              'Layihə brauzerinizdə avtomatik saxlanılır və növbəti gəlişinizdə yerindədir.',
              '**Layihələr → Layihəni saxla** onu `.json` faylı kimi yükləyir, **Layihə aç** geri açır. **Yeni layihə** boş layihə başladır.',
              '**Geri al** diaqramın silinməsini, yeni layihəni və ya fayl açmağı geri qaytarır.'
            ]
          }
        ]
      },
      'project-library': {
        title: 'Saxlanılmış layihələr, kitabxana və layihə JSON-u',
        body: [
          '**Layihələr → Saxlanmış layihələr** bu cihazda saxlanılmış layihələri göstərir. Oradan layihələr arasında keçin, kitabxanada silin və ya bərpa edin. **Yeni layihə** ayrı layihə başladır. **Layihəni saxla** redaktə olunan JSON export edir; **Layihə aç** layihə JSON-unu ayrı layihə kimi import edir. `.tex` exportu nəşr üçündür və layihənin ehtiyat nüsxəsini əvəz etmir.',
          'Köçürmək və ya bərpa etmək istədiyiniz hər nəşr üçün layihə JSON-u saxlayın. Kitabxana brauzerə bağlıdır; hesaba girmək bu layihələri başqa cihaza keçirmir.'
        ]
      },
      'safe-output': {
        title: 'Təhlükəsiz çıxış',
        body: [
          'Mətn sahələri LaTeX üçün qorunur, ona görə `#2`, `50%` və ya `R&D` kimi olduğu kimi yaza bilərsiniz. Yanlış mövqelər ötürülmüş kimi göstərilir; son sənədi export etməzdən əvvəl yazılışlarını düzəldin. Təfərrüat sahələrinə 500, həllərə 2000 simvola qədər sığır.'
        ]
      }
    }
  },
  history: {
    title: 'Tarixçə və seçilmişlər',
    intro:
      'ChessViewer işlədiyiniz mövqeləri yadda saxlayır. [Tarixçə](/fen-history) onları tapmağa, yenidən yükləməyə və səliqəyə salmağa imkan verir.',
    topics: {
      lists: {
        title: 'Siyahılar',
        body: [
          {
            bullets: [
              '**Aktiv** son mövqelərinizi yenidən köhnəyə doğru, say limiti olmadan saxlayır. Onlar bu brauzerin IndexedDB yaddaşındadır.',
              '**Seçilmişlər** Saxla düyməsi və ya kartdakı ulduzla qeyd etdiyiniz mövqelərdir. Seçilmişlər heç vaxt arxivlənmir və kəsilmir.',
              '**Arxiv** köhnə mövqeləri kənarda saxlayır. Aktiv siyahıya qaytarmaq üçün mövqeni yenidən aktivləşdirin. Özünüz silməsəniz, oradan heç nə silinmir.'
            ]
          }
        ]
      },
      status: {
        title: 'Status',
        body: [
          {
            head: ['Nişan', 'Mənası'],
            rows: [
              ['Təzə', 'Son 7 gündə istifadə olunub'],
              ['Köhnəlir', 'Son istifadədən 7–30 gün keçib'],
              ['Köhnə', '30 gün və ya daha çox istifadə olunmayıb'],
              [
                'Arxiv',
                '90 gün istifadə olunmayan uyğun mövqelər avtomatik Arxivə keçir'
              ]
            ]
          }
        ]
      },
      'autosave-and-duplicates': {
        title: 'Avtomatik saxlama və təkrarlar',
        body: [
          {
            bullets: [
              'Redaktə zamanı hər sessiyanın bir **Qaralama** kartı son dəyişiklikdən bir neçə saniyə sonra yerində yenilənir. Otuz dəyişiklik heç vaxt otuz kart yaratmır.',
              'Tarixçədə olan mövqeni saxlamaq nüsxə yaratmır, həmin kartı yeniləyir. Fiqurlar, gediş növbəsi, rokirovka və en passant uyğundursa, iki mövqe eyni sayılır; gediş sayğacları nəzərə alınmır. Popeye məsələlərində tapşırıq, şərtlər və seçimlər də müqayisə olunur.',
              '**Yadda saxla** düyməsi, kartı ulduzlamaq, başlıq və ya qeyd əlavə etmək qaralamanı avtomatik saxlamanın heç vaxt əvəzləmədiyi daimi karta çevirir.'
            ]
          }
        ]
      },
      'drafts-versus-move-tree': {
        title: 'Qaralamalar, daimi kartlar və gediş ağacı',
        body: [
          'İşçi qaralama eyni sessiyadakı dəyişiklikləri izləyir. Qəsdən saxlama və ya başlıq, qeyd, etiket dəyişikliyi onu təkrar istifadə olunan karta çevirir. Sonrakı redaktə həmin kartı əvəz etmədən yeni qaralama yarada bilər. Kartı yenidən açmaq onun mövqeyindən başlayır, ilkin analiz ağacını bərpa etmir.',
          'Hər ikisi lazımdırsa, ikisini də saxlayın: mövqeni Tarixçədə, analiz panelindən isə Stockfish analizini PGN, Popeye nəticəsini mətn kimi.'
        ]
      },
      'find-a-position': {
        title: 'Mövqeni tapmaq',
        body: [
          {
            bullets: [
              '**Status**, **növ**, **etiket**, **mənbə** (Əl ilə daxil edilmiş, Export, Sürüşdürmə) və **Başlanğıc** / **Son** tarix aralığı üzrə süzün. Son fəaliyyətə, yaranma tarixinə və ya başlığa görə sıralayın.',
              '**Axtar** FEN-i, başlığı, qeydləri və etiketləri, Popeye məsələlərində isə müəllifi, başlığı, tapşırığı və şərtləri yoxlayır.',
              '**Aç** mövqeni redaktorda açır; klassik mövqelər Standart, fairy mövqelər Fairy şahmat səhifəsində açılır.'
            ]
          }
        ]
      },
      'card-actions': {
        title: 'Mövqeləri yükləmək, kopyalamaq, etiketləmək və seçmək',
        body: [
          {
            bullets: [
              '**Aç** aktiv kartı uyğun redaktorda açır. FEN və ya Popeye yazılışını kopyalama ikonu ilə götürün. Qələm kartın başlığını, qeydlərini və etiketlərini dəyişir; limit başlıq üçün 120, qeydlər üçün 4000 simvol, hər biri 32 simvola qədər 16 etiketdir.',
              '**Arxivlə** kartı aktiv siyahıdan gizlədir. Arxivdə qaytarmaq üçün **Aktivləşdir**, istifadədən çıxarmaq üçün **Sil** düyməsini basın. Silmək seçilmişin ulduzunu götürməkdən fərqlidir.',
              'Qrupla işləmək üçün kartlardakı seçim qutularından istifadə edin. Əmrlər cari siyahıdan asılıdır. Kiçik köçürmə üçün seçilmiş kartları, ehtiyat nüsxə üçün bütün tarixçəni export edin.'
            ]
          }
        ]
      },
      'details-for-composers': {
        title: 'Kompozitorlar üçün təfərrüatlar',
        body: [
          {
            bullets: [
              'Hər kart növünü, fiqur sayını, Popeye məsələlərində isə müəllifi, başlığı, tapşırığı və şərtləri göstərir.',
              'Turnir adı, ideya və ya versiya qeydi kimi öz **başlıq**, **qeyd** və **etiketlərinizi** qələm ikonu ilə əlavə edin.',
              'Kartları seçib bir addımda seçilmişlərə əlavə edin, arxivləyin, yenidən aktivləşdirin və ya export edin. **Export** JSON faylı saxlayır, **İdxal** mövcud mövqeləri əvəz etmədən onu geri birləşdirir.'
            ]
          }
        ]
      },
      'sync-between-devices': {
        title: 'Cihazlar arasında sinxronizasiya',
        body: [
          {
            bullets: [
              'Hesaba daxil olanda hər kart ayrıca sinxronlanır. Fərqli cihazlarda fərqli sahələrdəki dəyişikliklər, məsələn birində başlıq, digərində etiketlər, birləşdirilir.',
              'Eyni sahə sinxronizasiyadan əvvəl iki cihazda dəyişibsə, bütün cihazlar eyni versiyada qərarlaşır, digəri isə kartda saxlanılır. **Ziddiyyət** nişanı onu istifadə etməyə, fərqli mövqeni ayrıca kart kimi saxlamağa və ya imtina etməyə imkan verir.',
              'Arxiv və silinmə vəziyyəti sinxronizasiyada izlənir, ona görə köhnə oflayn nüsxə silinmiş kartı geri gətirmir. Mövqeni sonra qaytarmaq istəyirsinizsə, Arxivdən istifadə edin.'
            ]
          }
        ]
      }
    }
  },
  settings: {
    title: 'Ayarlar və hesab',
    intro:
      '[Ayarlar](/settings) seçimlərinizi, məlumatlarınızı və daxil olmusunuzsa, hesabınızı və təhlükəsizliyinizi əhatə edir.',
    topics: {
      'settings-pages': {
        title: 'Ayar səhifələri',
        body: [
          {
            head: ['Səhifə', 'Nəyi idarə edir'],
            rows: [
              [
                'Hesab',
                'Görünən ad, hesab təfərrüatları və bulud sinxronizasiyası.'
              ],
              [
                'Görünüş və əlçatanlıq',
                'Açıq, tünd və ya sistem mövzusu; standart və ya yüksək kontrast; rəng görmə rejimi (deyteranopiya, protanopiya, tritanopiya), azaldılmış hərəkət və sürüşdürmə həssaslığı.'
              ],
              [
                'Lövhə görünüşü',
                'Lövhə və export üçün xana rəngləri və fiqur dəsti.'
              ],
              [
                'Təhlükəsizlik',
                'İkimərhələli giriş, şifrənin dəyişdirilməsi, bütün cihazlardan çıxış və son təhlükəsizlik hadisələri. Yalnız daxil olmuş hesablar üçün.'
              ],
              [
                'Məlumatların idarəsi',
                'Hər biri öz Təmizlə düyməsi ilə kateqoriyalar üzrə yaddaş, JSON ehtiyat nüsxənin exportu və importu, FEN tarixçəsinin silinməsi və ya bütün məlumatların sıfırlanması.'
              ]
            ]
          }
        ]
      },
      'device-preferences': {
        title: 'Mövzu, kontrast, hərəkət və sürüşdürmə həssaslığı',
        body: [
          '**Sistem** əməliyyat sisteminizin mövzusuna uyğunlaşır. **Yüksək kontrast** idarə elementlərini daha aydın edir. Rəng görmə rejimləri interfeysi deyteranopiya, protanopiya və ya tritanopiya ilə göstərir; export olunan diaqramlara təsir etmir. Lövhə görünüşü tətbiqin açıq və ya tünd mövzusundan asılı deyil.',
          'Sistem hərəkətini, azaldılmış və ya tam hərəkəti seçin. Sürüşdürmə həssaslığı Aşağı (təsadüfi toxunuşları nəzərə almır) ilə Yüksək (daha tez götürür) arasındadır; jest çətindirsə, klik və ya toxunuşla qoyun.'
        ]
      },
      'accounts-and-sync': {
        title: 'Hesab və sinxronizasiya',
        body: [
          {
            bullets: [
              'Hesab istəyə bağlıdır. Tarixçə və ayarları cihazlar arasında sinxronlamaq üçün [Qeydiyyat](/auth/sign-up) səhifəsində yaradın; ilk girişdə uyğun lokal tarixçə və ayarlar yüklənə bilər. Sinxronizasiya yüklənmiş faylları və ya bütün brauzer iş sahəsini köçürmür.',
              'Məlumatlar Supabase-də sətir səviyyəli təhlükəsizliklə saxlanılır: sətirlərinizi yalnız sizin hesabınız oxuya və yaza bilər.',
              'Əlavə qorunma üçün Təhlükəsizlik bölməsində **ikimərhələli girişi** yandırın. Onda daxil olarkən doğrulama tətbiqinizdəki kod istənilir.',
              'Hesabınızı və bütün bulud məlumatlarını silmək üçün Hesab bölməsindəki **Hesabı sil** düyməsindən istifadə edin və ya {email} ünvanına yazın.'
            ]
          }
        ]
      },
      'account-management': {
        title: 'Hesab profili, e-poçt və şifrənin bərpası',
        body: [
          {
            bullets: [
              'Hesab yaratmaq üçün [Qeydiyyat](/auth/sign-up) səhifəsini açın, sonra e-poçt ünvanını təsdiqləyin. Daxil ola bilmirsinizsə, [Şifrəni unutmusunuz](/auth/forgot-password) səhifəsini açın və e-poçtunuza gələn linklə yeni şifrə qoyun.',
              'Hesab bölməsində görünən adı qələmlə dəyişin. E-poçtu dəyişmək üçün **E-poçtu dəyiş** seçin və yeni ünvana gələn linki açın. Dəyişiklik təsdiqlənənə qədər cari ünvan qüvvədə qalır.',
              '**Hesab məlumatları** giriş üsulunu, üzvlük tarixini, son girişi, istifadəçi ID-sini və dəstək üçün təsdiq ID-sini göstərir. Sonuncunu dəstək istəyəndə verin.'
            ]
          }
        ]
      },
      'two-factor-recovery': {
        title: 'İkimərhələli giriş, bərpa kodları və sessiyalar',
        body: [
          {
            bullets: [
              'İkimərhələli girişi **Təhlükəsizlik** bölməsində yandırın. Hesabı doğrulama tətbiqinə əlavə edin, sonra təsdiq kodunu yazıb quraşdırmanı bitirin.',
              'Bərpa kodlarını təhlükəsiz yerdə saxlayın. Doğrulama tətbiqi əlinizdə deyilsə, girişi təsdiqləyərkən bərpa kodu seçimini işlədin. İstifadə olunmuş kod təkrar işləmir.',
              '**Son fəaliyyət** bölməsində şifrə dəyişikliyi və uğursuz giriş kimi son təhlükəsizlik hadisələrinə baxın. Tanımadığınız hadisə görsəniz, **Hər yerdən çıx** seçin və şifrənizi dəyişin.'
            ]
          }
        ]
      },
      backups: {
        title: 'Ehtiyat nüsxələr',
        body: [
          {
            bullets: [
              '**Məlumatları export et** lövhələrinizin, tarixçənin və ayarların JSON ehtiyat nüsxəsini bu brauzerdən yükləyir.',
              '**Məlumatları idxal et** ehtiyat nüsxəni bərpa edir: fayldakı ayarlar indikiləri əvəz edir, tarixçə isə mövcud olanla birləşdirilir.',
              'Bu saytın brauzer məlumatını silmək hesabın sinxronlamadığı işləri də silə bilər. Əvvəlcə ehtiyat nüsxəni export edin və LaTeX layihələrini ayrıca saxlayın.'
            ]
          }
        ]
      },
      'backup-scope': {
        title: 'Ehtiyat nüsxəyə və bulud sinxronizasiyasına nə daxildir',
        body: [
          {
            head: ['Element', 'Necə saxlamaq və ya köçürmək'],
            rows: [
              [
                'Tarixçə və seçilmişlər',
                'Hesab sinxronizasiyası, Tarixçə JSON-u və ya Ayarlar → Məlumat exportu.'
              ],
              [
                'Dəstəklənən ayarlar',
                'Hesab sinxronizasiyası və ya Ayarların JSON ehtiyat nüsxəsi.'
              ],
              [
                'LaTeX layihələri',
                'Hər layihənin JSON-unu saxlayın. Layihə kitabxanası hesabınızla sinxronlanmır.'
              ],
              [
                'Mühərrik qiymətləri',
                'Lokal keş. Vacib nəticələri analizin yükləmə düyməsi ilə saxlayın.'
              ],
              [
                'PNG, JPEG, SVG və ZIP faylları',
                'Yüklədiyiniz faylları öz qovluqlarınızda və ya ehtiyat nüsxənizdə saxlayın.'
              ]
            ]
          },
          'Ayarlar 64 MB-a qədər JSON ehtiyat nüsxə qəbul edir. Ayarları bərpa edəndən və ya kateqoriya siləndən sonra səhifəni yeniləyin ki, açıq tətbiq onları yenidən oxusun. **Lövhə və görünüş** bölməsini təmizləmək mühərrik keşini də silir. Məlumatı silməzdən əvvəl ehtiyat nüsxə saxlayın.'
        ]
      }
    }
  },
  notation: {
    title: 'Mövqe yazılışı',
    intro:
      'Klassik mövqe üçün FEN, vizual simvollar üçün Fairy FEN, qaydaları və müəllif məlumatı ilə tam kompozisiyanı saxlamaq üçün Popeye girişindən istifadə edin.',
    topics: {
      'fen-fields': {
        title: 'FEN-in altı sahəsi',
        body: [
          { pre: START_POSITION },
          {
            head: ['Sahə', 'Nə yazılır'],
            rows: [
              [
                '1. Düzülüş',
                '8-ci üfüqidən 1-ciyə qədər / ilə ayrılan səkkiz üfüqi. Hər üfüqini a-dan h-a oxuyun. 1–8 rəqəmləri ardıcıl boş xanaları bildirir.'
              ],
              ['2. Gediş növbəsi', '`w / b`'],
              [
                '3. Rokirovka',
                'K və Q ağların qısa və uzun, k və q qaraların rokirovka hüquqlarıdır. Hüquq yoxdursa, - yazın.'
              ],
              [
                '4. En passant',
                '3-cü və ya 6-cı üfüqidəki xana, yoxdursa -. Bu, piyadanın durduğu yox, üzərindən keçdiyi xanadır.'
              ],
              [
                '5. Yarımgediş sayğacı',
                'Son vurma və ya piyada gedişindən keçən yarımgedişlər; 0-dan başlayır.'
              ],
              [
                '6. Gediş nömrəsi',
                '1-dən başlayır və qaraların gedişindən sonra artır.'
              ]
            ]
          },
          'Ağlar üçün `K Q R B N P`, qaralar üçün `k q r b n p` yazın. Diaqram üçün yalnız düzülüş də qəbul olunur, `w - - 0 1` avtomatik əlavə edilir. Digər məlumatları yazırsınızsa, altı sahənin hamısını yazın. Mühərrik mövqeni qaydalı oyun mövqeyi kimi analiz edə bilməsə də, redaktor onu təsvir üçün qəbul edir.'
        ]
      },
      'worked-examples': {
        title: 'İzahlı nümunələr',
        body: [
          'Bu en passant nümunəsində ağ piyada e5-də, iki xanalıq gedişdən sonra qara piyada d5-dədir və ağlar d6-da vura bilər. Sahələrə baxmaq üçün həmin sətri redaktora yapışdırın.',
          { pre: EN_PASSANT_POSITION },
          'Bu Fairy FEN nümunəsində `-*2Q` bir xanadır: e5-də 180° döndərilmiş neytral vəzir işarəsi. Gediş qaydası daşımır.',
          { pre: FAIRY_POSITION }
        ]
      },
      'choose-notation': {
        title: 'FEN, Fairy FEN, Popeye və PGN',
        body: [
          {
            head: ['Format', 'Nəyi saxlayır', 'Harada istifadə olunur'],
            rows: [
              [
                'FEN',
                'Bir klassik mövqe və onun gediş məlumatı.',
                'Standart, Tarixçə, şəkil exportu, toplu export, LaTeX.'
              ],
              [
                'Fairy FEN',
                'Neytral, döndərilmiş və ya işarə simvolları olan bir mövqe.',
                'Fairy Chess Studio, Tarixçə, şəkil exportu, toplu export, fairy tərtibatlı LaTeX.'
              ],
              [
                'Popeye .inp, Olive .olv',
                'Mövqe ilə birlikdə məsələ qaydaları, adlı fiqurlar, atributlar, əkizlər və müəllif məlumatı.',
                'Fairy Chess Studio/Popeye və dəstəklənən diaqram importları.'
              ],
              [
                'PGN',
                'Gedişlər ardıcıllığı, istəyə görə variant və işarələrlə.',
                'Stockfish analizindən yükləyin. FEN sahəsi PGN deyil, mövqe yazısı gözləyir.'
              ]
            ]
          },
          'ChessViewer-in Fairy FEN-i diaqram yazılışıdır. Fairy-Stockfish-in variant FEN-i başqa razılaşmadan istifadə edir; ixtiyari variant hərfləri burada adlı fiqur demək deyil.'
        ]
      },
      'input-limits': {
        title: 'Yoxlama və giriş limitləri',
        body: [
          {
            bullets: [
              'Hər üfüqi cəmi səkkiz xana olmalıdır. Yeddi / işarəsini və hərflərin böyük-kiçikliyini yoxlayın.',
              'Gediş növbəsi `w` və ya `b` olmalıdır. Rokirovka hərfləri təkrarlana bilməz; en passant `-` və ya a–h şaqulisi ilə 3 və ya 6 qəbul edir.',
              'Yarımgediş sayğacı mənfi olmayan tam ədəddir. Gediş nömrəsi ən azı 1 olmalıdır.',
              'Mövqe limiti FEN üçün 93, Fairy FEN üçün 285, bir Popeye məsələsi üçün 32 768 simvoldur. **İdxal** düymələrinin ayrıca fayl ölçüsü limiti var.'
            ]
          },
          'Popeye `Pieces` sətrində at üçün `S`, Nightrider üçün `N` yazın. Adi FEN və Fairy FEN-də at `N`-dir. Import oluna bilən nümunə [Popeye faylları](/docs/fairy-chess) bölməsindədir.'
        ]
      }
    }
  },
  shortcuts: {
    title: 'Klaviatura və toxunuş',
    intro:
      'Bütün redaktorlar siçansız işləyir. macOS-da cədvəldəki [[Ctrl]] yerinə [[Cmd]] işlədin. Mətn sahəsində yazarkən qısayollar işləmir.',
    topics: {
      editor: {
        title: 'Redaktor',
        body: [
          {
            head: ['Düymələr', 'Əməliyyat'],
            rows: [
              ['[[Ctrl]] + [[Z]]', 'Geri al'],
              [
                '[[Ctrl]] + [[Y]] və ya [[Ctrl]] + [[Shift]] + [[Z]]',
                'Yenidən et'
              ],
              [
                '[[←]] və [[→]], analiz açıq olanda',
                'Əvvəlki və növbəti gediş'
              ],
              ['[[↑]] və [[↓]], analiz açıq olanda', 'Xəttin başı və sonu'],
              ['[[F]]', 'Lövhəni çevir'],
              ['[[Delete]] və ya [[Backspace]]', 'Seçilmiş fiquru sil'],
              ['[[Esc]]', 'Cari seçimi ləğv et və ya pəncərəni bağla']
            ]
          }
        ]
      },
      board: {
        title: 'Lövhə',
        body: [
          {
            head: ['Düymələr', 'Əməliyyat'],
            rows: [
              ['[[Tab]]', 'Fokusu lövhəyə keçir'],
              ['Ox düymələri', 'Kursoru xanalar arasında hərəkət etdir'],
              [
                '[[Enter]] və ya [[Space]]',
                'Kursorun altındakı fiquru götür, sonra qoy'
              ],
              [
                '[[Delete]] və ya [[Backspace]]',
                'Kursorun altındakı fiquru sil'
              ],
              ['[[Esc]]', 'Götürülmüş fiquru yerinə qaytar']
            ]
          },
          'Ekran oxuyucusu bütün mövqeni və hər dəyişikliyi elan edir. Palitradakı fiquru [[Enter]] ilə götürüb eyni düymələrlə lövhəyə qoymaq olar.'
        ]
      },
      palette: {
        title: 'Palitra qısayolları',
        body: [
          {
            head: ['Düymələr', 'Əməliyyat'],
            rows: [
              [
                '1–6',
                'Şah, vəzir, top, fil, at, piyada seçir. Cari rəng saxlanılır.'
              ],
              [
                'Fairy-də 7–0',
                'Dairə, xaç, kvadrat, üçbucaq seçir (7, 8, 9, 0). Ulduz və dama palitradadır.'
              ],
              [
                'C / Shift+C',
                'Rəngi irəli / geri dəyişir. Fairy-də neytral da var.'
              ],
              [
                'Fairy-də R / Shift+R',
                'Seçilmiş simvolu saat əqrəbi istiqamətində / əksinə döndərir.'
              ],
              [
                'Gediş üzərində Shift+F10',
                'Gedişin variant və işarə menyusunu açır.'
              ]
            ]
          },
          'Palitra qısayolu fokusu lövhəyə keçirir. Seçilmiş fiquru qoymaq üçün ox düymələrindən, Enter və ya Space-dən istifadə edin.'
        ]
      },
      'touch-and-pointer': {
        title: 'Toxunuş, göstərici və klaviatura alternativləri',
        body: [
          {
            bullets: [
              'Palitradakı fiqura, sonra xanaya toxunun və ya klikləyin. Lövhədəkini yerindən tərpətmək üçün onu, sonra hədəf xananı seçin. Ləğv etmək üçün başlanğıc xananı yenidən seçin. Palitradan seçilmiş fiquru təkrar-təkrar qoymaq olar.',
              'İşarə və ya ox rejimini klik, toxunuş və ya klaviatura ilə işlədin. Həm fiqur qoymaq, həm ox çəkmək üçün sürüşdürmə məcburi deyil.',
              'İdarə elementləri arasında Tab ilə irəli, Shift+Tab ilə geri keçin. Lövhə bir Tab dayanacağıdır; oxlar görünən istiqamətdə xanalar arasında hərəkət edir. Fokus lövhədən və ya oxla idarə olunan sahələrdən çıxanda səhifə adi qaydada sürüşür.',
              'Pəncərəni bağlamaq və ya lövhə alətindən çıxmaq üçün Escape basın. Fokus pəncərəni açdığınız düyməyə qayıdır. Kontrast, hərəkət və toxunuş həssaslığı [Görünüş və əlçatanlıq](/settings?tab=appearance) bölməsindədir.'
            ]
          }
        ]
      }
    }
  },
  troubleshooting: {
    title: 'Problemlərin həlli',
    intro:
      'Ekranda gördüyünüzə görə həlli tapın. Addımları adı çəkilən düymələrlə izləyin.',
    topics: {
      'board-does-not-update': {
        title: 'Lövhə yenilənmir və ya fiqur tərpənmir',
        body: [
          {
            bullets: [
              'Yazılış yanlış olanda lövhə son düzgün mövqeni göstərə bilər. Sahənin altındakı xətaya baxın və [altı sahənin izahından](/docs/notation) istifadə edin.',
              'Növbənin kimdə olduğunu və **Şahmat qaydalarına əməl et** seçiminin açıq olub-olmadığını yoxlayın. Onu lövhənin yanında, Kompüter analizi açıqdırsa, Mühərrik ayarlarında söndürün. Fiqurları tərpətməzdən əvvəl Sil, İşarələ və ya Ox rejimindən çıxmaq üçün [[Escape]] basın.',
              'Sürüşdürmə səhifəni tərpədirsə, fiqura, sonra hədəf xanaya toxunun və ya lövhəyə fokuslanıb [klaviaturadan](/docs/shortcuts) istifadə edin. [Sürüşdürmə həssaslığı](/settings?tab=appearance) sürüşdürmənin nə qədər tez başladığını dəyişir.'
            ]
          }
        ]
      },
      'engine-does-not-start': {
        title: 'Mühərrik başlamır və ya nəticə natamamdır',
        body: [
          {
            bullets: [
              'Paneldəki açarı yoxlayın və ilk istifadədə mühərrik fayllarının yüklənməsini gözləyin. Yükləmə alınmasa, sabit internetlə yenidən cəhd edin.',
              'Stockfish analizə yararlı klassik mövqe gözləyir. Şahları, piyadaları, növbəni və gediş məlumatını yoxlayın. Fairy kompozisiya üçün Fairy Chess Studio-nu açın və Popeye-ı başlatmazdan əvvəl məsələni tətbiq edin.',
              'Popeye axtarışı natamamdırsa, vaxt limitini yoxlayın. Yazılış və ya həlledici xətası həlli olmayan tamamlanmış axtarışdan fərqlidir. Sadə tapşırıqla başlayın, sonra problemi tapmaq üçün şərt və seçimləri bir-bir əlavə edin.',
              'Cihaz çətinlik çəkirsə, daha qısa vaxt, az variant və ya az yaddaşla başlayın. Bax: [mühərrik ayarları və çıxışı](/docs/engines).'
            ]
          }
        ]
      },
      'popeye-import-problems': {
        title: 'Popeye faylı yüklənmir və ya həll olunmur',
        body: [
          {
            bullets: [
              'Faylda tam məsələ bloklarının olduğunu və ölçüsünün 1 MB-ı keçmədiyini yoxlayın. Çoxməsələli faylda cari kompozisiya redaktorun göstərə bilmədiyi fiqurlardan istifadə edirsə, başqa məsələ seçin.',
              'Göstərilə bilən diaqramda dəstəklənməyən həlledici əmri və ya yanlış parametr ola bilər. Birmənalı olmayan qısaltmalar əvəzinə şərt və ya seçimin tam adını yazın. Popeye fiqurlarında at üçün `S`, Nightrider üçün `N` olduğunu yoxlayın.',
              '**Məsələ** forması **Lövhəyə tətbiq et** basılana qədər lövhəni dəyişmir. Mühərrikin gediş qaydaları üçün vizual simvolu döndərmək əvəzinə adlı fiqur seçin.'
            ]
          }
        ]
      },
      'clipboard-and-downloads': {
        title: 'Bufer, yükləmə və ya qovluq bloklanıb',
        body: [
          {
            bullets: [
              'Bufer düyməsi oxuya bilmirsə, mətni birbaşa [[Ctrl]]/[[Cmd]] + [[V]] ilə yapışdırın. Şəkil kopyalamaq mümkün deyilsə, PNG yükləyin; paylaşmaq üçün pəncərədəki linki seçib kopyalayın.',
              'Brauzer bir neçə avtomatik yükləməni bloklayırsa, **ZIP yüklə** seçin. Qovluğa giriş yoxdursa, ZIP yükləyib istədiyiniz yerdə açın.',
              'Çap olunmuş lövhənin ölçüsü səhvdirsə, çap pəncərəsində səhifəyə sığdırmanı söndürün və tərtibat proqramında eni yoxlayın. SVG üçün fiziki eni həmin proqramda təyin edin.'
            ]
          }
        ]
      },
      'latex-compile-errors': {
        title: 'LaTeX çıxışı lövhəni ötürür və ya kompilyasiya olunmur',
        body: [
          {
            bullets: [
              'Ötürülmüş diaqramların siyahısında yanlış yazılışı yoxlayın. Fairy mövqelər üçün **Məsələ diaqramı** seçin; adlı və ya xüsusi simvolun dəqiq görünüşü vacibdirsə, şəkil exportundan istifadə edin.',
              '**Sənəd** çıxışını birbaşa kompilyasiya edin. **Parça** və ya **Fiqur** çıxışını mövcud sənədə qoyun və lazım olan paketləri onun preambulasına əlavə edin.',
              'Paket çatışmırsa, Export vərəqindəki quraşdırma əmrini işlədin. Lövhələr sütuna sığmırsa, lövhə ölçüsünü və ya sütun sayını azaldın, yaxud çap enini artırın.'
            ]
          }
        ]
      },
      'missing-work': {
        title: 'Mövqelər, layihələr və ya ayarlar yoxdur',
        body: [
          {
            bullets: [
              'İstifadə etdiyiniz brauzer profilini və sayt ünvanını yoxlayın. Hesabla sinxronlanan tarixçə üçün hesabı yoxlayın. Mövqenin itdiyini düşünməzdən əvvəl Tarixçədə filtrləri silin, **Seçilmişlər** və **Arxiv** siyahılarına baxın.',
              'Saxlanılmış layihəyə qayıtmaq üçün LaTeX Studio-da **Layihələr → Saxlanmış layihələr** açın və ya onu layihənin JSON faylından bərpa edin. Brauzer məlumatını silməzdən əvvəl layihələri ayrıca export edin.',
              'Tarixçə sinxronizasiyasında ziddiyyət olarsa, həmin kartın **Ziddiyyət** nişanını açın. Hər iki mövqe lazımdırsa, ikisini də saxlayın. Bax: [ehtiyat nüsxə və bərpa seçimləri](/docs/settings).'
            ]
          }
        ]
      }
    }
  }
};
