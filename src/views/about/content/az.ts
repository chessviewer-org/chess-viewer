import type { AboutText } from '@/views/about/aboutText';

export const aboutText: AboutText = {
  page: {
    title: 'ChessViewer haqqında',
    content: 'Haqqında bölməsinin məzmunu',
    sections: 'Haqqında bölmələri',
    loading: 'Dəyişikliklər yüklənir…',
    groups: { project: 'Layihə', help: 'Kömək', community: 'İcma' },
    tabs: {
      about: 'ChessViewer haqqında',
      changelog: 'Dəyişikliklər',
      privacy: 'Məxfilik',
      faq: 'Suallar',
      contact: 'Əlaqə',
      contribute: 'Töhfə',
      donate: 'Dəstək ol',
      thanks: 'Təşəkkürlər'
    }
  },
  about: {
    lead: 'ChessViewer klassik və Fairy şahmat mövqelərini qurmaq, sonra onları çap və ekran üçün yüksək keyfiyyətli şəkilə, yaxud kitab üçün LaTeX koduna çevirmək üçün pulsuz alətdir. Fiqurları lövhəyə düzün, üslub seçin və endirin. Heç nə quraşdırmaq və qeydiyyatdan keçmək lazım deyil: hər şey brauzerdə işləyir.',
    why: {
      title: 'Niyə yaradılıb?',
      body: [
        'Kitab, məqalə, YouTube videosu və ya şagirdlərin iş vərəqi üçün səliqəli şahmat diaqramı lazımdır? ChessViewer məhz bunun üçündür: qurduğunuz mövqeni mümkün qədər aydın və təmiz diaqrama çevirir. Mövqeni yoxlamaq istəsəniz, Stockfish klassik şahmatı təhlil edir, Popeye isə Fairy şahmat məsələlərini həll edir. Hər ikisi brauzerdə işləyir. Proqram sizinlə oyun oynamır.',
        'Üstəlik, tam pulsuzdur: reklam yoxdur, arxa planda sizi izləyən kod yoxdur, «Premium-a keçin» pəncərələri yoxdur.'
      ]
    },
    audience: {
      title: 'Kimlər üçündür?',
      items: [
        '**Müəllimlər və məşqçilər:** şagirdlər üçün iş vərəqləri və slaydlar hazırlayanlar.',
        '**Müəlliflər və bloqçular:** məqalə və kitablara çap keyfiyyətli (yüksək DPI) şəkillər əlavə edənlər.',
        '**YouTube müəllifləri və yayımçılar:** video üzlükləri üçün lövhə şəkilləri hazırlayanlar.',
        '**Məsələ tərtibçiləri:** Popeye fiqurları və şərtləri ilə Fairy şahmat məsələləri quran, onları həlledici ilə yoxlayıb çapa hazırlayanlar.',
        '**Proqramçılar:** FEN sətrini birbaşa şəkilə çevirmək istəyənlər.'
      ]
    },
    features: {
      title: 'Nələr etmək olar?',
      items: [
        '**Sadə idarəetmə.** Fiquru götürüb istədiyiniz xanaya qoyun. Lövhəni çevirin, koordinatları gizlədin və ya göstərin.',
        '**FEN dəstəyi.** Hazır FEN sətriniz var? Yapışdırın, lövhə dərhal yenilənsin. Səhv varsa, ChessViewer bunu exportdan əvvəl bildirir.',
        '**Əsl keyfiyyət.** [Diaqramı export edin](/export): PNG, JPEG və ya SVG. Keyfiyyəti mətbəə səviyyəsinə, 1200 DPI-a qədər artırmaq olar.',
        '**Toplu export.** İş vərəqi və ya məqalə üçün bir neçə mövqe lazımdır? [Toplu export](/advanced-fen) səhifəsinə 10-a qədər FEN sətri yapışdırın və bütün şəkilləri bir ZIP faylında endirin.',
        '**Fairy şahmat.** Neytral və döndərilmiş fiqurlar, Popeye-ın 162 adlı fiquru, bütün şərtləri və seçimləri, Popeye fayllarının idxalı və exportu, məsələnin həlli üçün Popeye 4.103.',
        '**LaTeX studiyası.** 100-ə qədər mövqeni müəlliflər, tapşırıqlar və həllərlə birlikdə kitab və bülletenlər üçün LaTeX koduna çevirin.',
        '**Kompüter təhlili.** Klassik mövqelər üçün Stockfish 18 və ya 19, namizəd variantlar və gediş ağacı. Bütün hesablama cihazınızda aparılır.',
        '**Öz üslubunuz.** Lövhənin rənglərini və fiqurların görünüşünü işinizə uyğun seçin.',
        '**Avtomatik saxlama.** İşiniz itmir: mövqelər bu cihazda tarixçəyə yazılır. Onları axtarın, etiketləyin, seçilmişlərə əlavə edin və istədiyiniz vaxt davam edin.',
        '**Bazalarda axtarış.** Mövqenin əvvəllər oynanıb-oynanmadığını bilmək istəyirsiniz? Klassik mövqeni bir kliklə Lichess və ChessDB-də yoxlayın və ya PDB və YACPDB-də hazır doldurulmuş axtarışı açın (hər ikisi öz saytında giriş tələb edir).'
      ]
    },
    account: {
      title: 'Qeydiyyat vacibdir?',
      body: [
        'Xeyr. Saytı açıb işə başlayın, hər şey brauzerinizdə qalır. Hesab yaratsanız, mövqeləriniz və parametrləriniz telefon və kompüteriniz arasında sinxronlaşır. Məlumatlarınız verilənlər bazasında sətir səviyyəli təhlükəsizliklə qorunur: sətirlərinizi yalnız sizin hesabınız oxuya bilər. Əlavə qoruma üçün iki mərhələli doğrulamanı da yandıra bilərsiniz.'
      ]
    },
    idea: {
      title: 'İdeya',
      body: [
        'ChessViewer əvvəlcə bir nəfərin ehtiyacı üçün yaranıb: şəkil redaktorları ilə əlləşmədən və artıq funksiyalı proqrama pul ödəmədən tez və səliqəli şahmat diaqramı hazırlamaq. Məlum oldu ki, bu, başqalarına da lazımdır. Ona görə layihə açıq mənbəli edilib və hamıya təqdim olunub.',
        'Arxasında şirkət və ya investor yoxdur. Məlumatlarınız heç kimə satılmır, izləmə kukiləri yoxdur, burada heç nə pullu deyil. Bütün kod GitHub-dadır: oxuyun, öz kompüterinizdə işə salın və ya istədiyiniz vaxt töhfə göndərin.'
      ]
    },
    glance: {
      title: 'Qısaca',
      license: 'Lisenziya',
      source: 'Mənbə kodu',
      account: 'Hesab və sinxronizasiya',
      accountValue: 'İstəyə bağlı: məlumat sizin, brauzer sizin'
    }
  },
  contact: {
    lead: 'Layihə haqqında yazmaq istəyirsinizsə, düzgün kanal seçmək hər iki tərəfin işini asanlaşdırır. Qısası: başqalarına da faydalı ola biləcək texniki mövzular üçün GitHub-dan, yalnız sizə aid məsələlər üçün e-poçtdan istifadə edin.',
    bug: {
      title: 'Xəta tapmısınız və ya ideyanız var?',
      body: [
        'Nəsə işləmir, yoxsa «bunu da etsəydi, yaxşı olardı» dediyiniz bir ideya var? Ən uyğun yer GitHub-da issue açmaqdır. Xəta barədə yazırsınızsa, hansı brauzerdən istifadə etdiyinizi və xətanın necə baş verdiyini addım-addım qeyd edin. Nə qədər ətraflı yazsanız, o qədər tez düzəldərik.'
      ],
      action: 'GitHub-da issue açın'
    },
    question: {
      title: 'Sualınız var və ya nəyisə müzakirə etmək istəyirsiniz?',
      body: [
        '«Bunu necə edim?» və ya «belə bir funksiya əlavə olunsa, necə olar?» kimi xəta olmayan ümumi sual və fikirlər üçün GitHub Discussions daha uyğundur. Bu, açıq forumdur: verdiyiniz sual və aldığınız cavab sonra eyni şeylə qarşılaşan başqasına da kömək edəcək.'
      ],
      action: 'Müzakirəyə başlayın'
    },
    email: {
      title: 'Şəxsi məsələlər (e-poçt)',
      body: [
        'Məsələ yalnız sizə aiddirsə (hesab problemi, silinmə sorğusu və ya açıq yazmaq istəmədiyiniz şəxsi mövzu), birbaşa e-poçt göndərin. Mümkün qədər tez oxuyub cavab verməyə çalışırıq.'
      ]
    },
    security: {
      title: 'Ciddi təhlükəsizlik boşluğu tapmısınız?',
      body: [
        'Ciddi təhlükəsizlik boşluğu tapmısınızsa, onu heç yerdə, o cümlədən GitHub-da açıq paylaşmayın. Kimsə bundan istifadə etməmiş problemi düzəltməliyik. Təhlükəsizlik barədə məlumatı birbaşa e-poçtumuza göndərin. Buna çox ciddi yanaşırıq və mümkün qədər tez tədbir görəcəyik.'
      ],
      action: 'E-poçtla məxfi bildirin'
    }
  },
  contribute: {
    lead: 'ChessViewer tam açıq mənbəlidir və açıq şəkildə inkişaf edir. Kod GitHub-dadır: hər kəs onu oxuya, öz kompüterində işə sala və təkmilləşdirə bilər. İnsanların həqiqətən istifadə etdiyi real layihəyə töhfə vermək istəyirsinizsə, buradan başlamaq olar.',
    tech: {
      title: 'Texnologiya (mənbə kodu)',
      body: [
        'Layihənin arxitekturası sadə və müasirdir: Preact və TypeScript ilə yazılıb, Vite ilə yığılır, üslubları Sass ilədir. Giriş və sinxronizasiya kimi server işlərini Supabase görür. Kod bazası kifayət qədər aydın sənədləşdirilib, tez bələd olarsınız.',
        'Layihəni klonlayıb bir əmrlə öz kompüterinizdə işə sala bilərsiniz. Şahmat lövhəsi kimi əsas funksiyaların heç biri gizli API açarı tələb etmir. Supabase açarları yalnız giriş və bulud funksiyaları üçün lazımdır, onlar da istəyə bağlıdır.'
      ],
      source: 'Mənbə koduna GitHub-da baxın',
      docs: 'Sənədləri oxuyun'
    },
    license: {
      title: 'Lisenziya',
      body: [
        'ChessViewer tətbiqinin kodu **{license}** ilə lisenziyalaşdırılıb. Qısası, onu istifadə etmək, öyrənmək, dəyişmək və paylaşmaq azaddır, lakin dəyişdirilmiş versiyanı işlədirsinizsə, mənbə kodunu eyni lisenziya ilə açmalısınız.',
        'Daxil edilmiş mühərriklərin, şriftlərin, ikonların və fiqur rəsmlərinin ayrıca şərtləri var. Bax: [üçüncü tərəf lisenziyaları](/licenses/README.md).'
      ],
      action: 'Lisenziyanı oxuyun'
    },
    help: {
      title: 'Necə kömək etmək olar',
      code: '**Kod yazın.** Açıq issue-lara baxın, maraqlı olanı seçin və pull request açın. Töhfə bələdçisi layihənin quraşdırılmasını və kod bazasının qaydalarını izah edir. İlk töhfələri məmnuniyyətlə qəbul edirik, bunun üçün ayrıca işarələnmiş issue-lar var.',
      bugs: '**Xətaları bildirin.** Aydın və təkrarlana bilən xəta təsviri ən faydalı köməklərdən biridir. Brauzerinizi, nə etdiyinizi, nə gözlədiyinizi və nə baş verdiyini yazın. Ekran şəkli də kömək edir.',
      docs: '**Sənədləri təkmilləşdirin.** Sənədlərdə nəsə aydın deyilsə, çatmırsa və ya səhvdirsə, düzəldin. Kiçik düzəlişlər yığılır və sizdən sonra gələn hər kəsə kömək edir.',
      share:
        '**Başqalarına deyin.** ChessViewer vaxtınıza qənaət edibsə, onu məşqçi, şahmat bloqçusu və ya iş vərəqi hazırlayan müəllimlə paylaşın. Kiçik açıq mənbəli alətlər məhz belə böyüyür.',
      guide: 'Töhfə bələdçisi',
      issues: 'Açıq issue-lara baxın'
    }
  },
  donate: {
    lead: 'Əvvəlcə ən vacibi: ChessViewer tam pulsuzdur və həmişə belə qalacaq. Saytda reklam, «Premium» abunəlik və ya pul müqabilində açılan gizli funksiya yoxdur. Bu alət vaxtınıza qənaət edibsə və layihəni dəstəkləmək istəyirsinizsə, minnətdar olarıq. Amma bu, heç vaxt məcburi və ya gözlənilən deyil.',
    why: {
      title: 'Niyə ianə qəbul edirik?',
      body: [
        'Açıq deyək: hazırda yalnız domen xərcini öz cibimizdən ödəyirik, qalan hər şey pulsuz planlarda işləyir. Layihə böyüdükcə və istifadəçilər artdıqca verilənlər bazasının pulsuz həddi dolacaq və ödənişli plana keçməli olacağıq. Hər kiçik ianə həm indiki domen xərcini, həm də gələcək baza və server xərclərini ödəməyə kömək edir.'
      ]
    },
    crypto: {
      title: 'Kriptovalyuta ilə ianə',
      body: ['Göndərməzdən əvvəl uyğun şəbəkəni seçin və ünvanı yoxlayın.'],
      copy: '{wallet} pul kisəsinin ünvanını kopyala',
      copyLabel: '{wallet} pul kisəsinin ünvanını buferə kopyala',
      copied: '{wallet} pul kisəsinin ünvanı kopyalandı',
      failed: 'Ünvanı kopyalamaq olmadı'
    },
    other: {
      title: 'Dəstəyin pulsuz yolları',
      body: [
        'Kömək təkcə pulla olmur. Kod yazmaq, yaxşı xəta təsviri göndərmək, sənədləri təkmilləşdirmək və alət haqqında başqa şahmatçılara danışmaq da çox faydalıdır.'
      ],
      code: 'GitHub-da töhfə verin.',
      share: 'ChessViewer-i şahmat diaqramı hazırlayanlarla paylaşın.',
      action: 'Layihəyə GitHub-da baxın'
    }
  },
  faq: {
    title: 'Tez-tez verilən suallar',
    lead: 'ChessViewer haqqında ən çox verilən sualların cavabları. Sualınız burada yoxdursa, [GitHub issues]({issues}) bölməsində soruşun və ya {email} ünvanına yazın.',
    items: [
      {
        q: 'ChessViewer nə edir?',
        a: 'Şahmat mövqeyi qurun, görünüşünü seçin və çap və ya ekran üçün export edin. Klassik mövqeləri Stockfish ilə təhlil etmək, Fairy şahmat məsələlərini Popeye ilə həll etmək də olar, hər şey birbaşa brauzerdə.'
      },
      {
        q: 'İstifadə üçün qeydiyyat lazımdır?',
        a: 'Xeyr. Bütün funksiyalar hesabsız işləyir. Qurduğunuz mövqelər, axtarış tarixçəniz və üslub parametrləriniz öz cihazınızda (brauzerdə) saxlanır. Hesab yalnız eyni məlumatların bir neçə cihazda, məsələn, həm kompüterdə, həm telefonda olmasını istəsəniz lazımdır.'
      },
      {
        q: 'Həqiqətən tam pulsuzdur?',
        a: 'Bəli, tamamilə. «Sınaq versiyası», «Premium funksiya» və ekranı dolduran reklam yoxdur. Hər funksiya hamı üçün pulsuzdur. ChessViewer açıq mənbəlidir, bütün kod GitHub-dadır.'
      },
      {
        q: 'Şəkilləri hansı format və ölçülərdə endirmək olar?',
        a: 'PNG, JPEG və SVG. PNG və JPEG üçün fiziki ölçünü santimetrlə təyin etmək və keyfiyyəti mətbəə səviyyəsinə, 1200 DPI-a qədər artırmaq olar. Diaqram həm ekranda, həm kağızda aydın görünür. Endirmək əvəzinə birbaşa buferə də kopyalaya bilərsiniz.'
      },
      {
        q: 'Lövhəyə mövqeni necə əlavə edim?',
        a: 'İki asan yol var: fiqurları palitradan lövhəyə sürükləyin və ya hazır FEN sətrini ekrandakı xanaya yapışdırın. ChessViewer onu dərhal yoxlayır və düzgün olan kimi mövqeni göstərir, səhv varsa, nə olduğunu deyir.'
      },
      {
        q: 'Bir neçə mövqeni birdən endirə bilərəm (toplu export)?',
        a: 'Bəli! Bunun üçün Advanced səhifəsi var. 10-a qədər FEN sətri yapışdırın, üslub seçin və bütün şəkilləri bir ZIP faylında alın. Bütün dəsti kitab və ya kurs üçün LaTeX studiyasına da göndərə bilərsiniz.'
      },
      {
        q: 'Hazırladığım şəkilləri kommersiya məqsədilə istifadə edə bilərəm?',
        a: 'ChessViewer və bütün funksiyaları pulsuzdur. Yaratdığınız mövqe və qeydlər sizindir, lakin export olunan şəkillərdə öz şərtləri olan fiqur rəsmləri də var. CC BY 4.0 müəllif göstərilməklə kommersiya istifadəsinə icazə verir. CC BY-NC-SA 4.0 qeyri-kommersiya istifadəsinə icazə verir, kommersiya istifadəsi üçün isə ayrıca icazə lazımdır. Nəşrdən əvvəl [fiqur dəstlərinin lisenziyalarını](/piece/ATTRIBUTION.md) yoxlayın.'
      },
      {
        q: 'Çox böyük şəkillərdə sayt niyə yavaşlayır?',
        a: '1200 DPI şəkil kompüterin yaddaşını (RAM) və prosessorunu çox yükləyən ağır hesablamadır. Səhifə donmasın deyə export addımlar arasında fasilə verir, onu dayandıra və ya ləğv edə bilərsiniz, amma böyük şəkillər yenə bir az vaxt aparır. Brauzer çətinlik çəkirsə, keyfiyyəti və ya lövhə ölçüsünü bir pillə azaldın.'
      },
      {
        q: 'Hansı brauzerlər dəstəklənir?',
        a: 'Chrome, Edge, Firefox və Safari-nin cari versiyaları dəstəklənir. Safari və telefonlar şəkil sahəsinin ölçüsünü məhdudlaşdırır, ona görə çox böyük exportlar orada bu həddə qədər kiçildilir. Ağır çap işləri üçün kompüterdə Chrome, Edge və ya Firefox daha geniş imkan verir.'
      },
      {
        q: 'ChessViewer-i kompüter və ya telefona tətbiq kimi quraşdıra bilərəm?',
        a: 'Brauzerinizdə varsa, «Ana ekrana əlavə et» və ya «Səhifəni tətbiq kimi quraşdır» seçimindən istifadə edin. Saytı yükləmək üçün internet lazımdır, diaqramlar isə brauzerinizdə, yerli olaraq redaktə olunur.'
      },
      {
        q: 'FEN sətri nədir?',
        a: 'FEN (Forsyth-Edwards Notation) istənilən şahmat mövqeyini kompüterlərin və proqramların anladığı bir qısa sətrə yığan standart formatdır. Hər fiqurun yerini, gediş növbəsini və bir neçə başqa kiçik məlumatı saxlayır. Mövqe təxminən belə görünür: `rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1`. Bütün şahmat saytları və bazaları FEN formatını dəstəkləyir.'
      }
    ]
  },
  privacy: {
    lead: 'ChessViewer sadə və şəffaf prinsipə əsaslanır: şəxsi məlumatlarınız və burada nə etdiyiniz bizim işimiz deyil. Hər şey birbaşa brauzerinizdə baş verir. Saytda reklam, izləmə kukiləri və reklam pikselləri yoxdur. Hesabınız yoxdursa, qurduğunuz mövqelər cihazınızda qalır. Yeganə istisna özünüzün başlatdığı baza axtarışıdır.',
    cards: [
      {
        title: 'Cihazınızda nə qalır (yerli məlumat)?',
        body: [
          'Qurduğunuz mövqelər, gediş ağacları, seçilmişlər, lövhə rəngləri və üslub parametrləri brauzerin yerli yaddaşında saxlanır. FEN tarixçəniz və saxlanmış mühərrik nəticələri brauzerin IndexedDB bazasındadır. Redaktə, export və kompüter təhlili cihazınızda işləyir: heç bir şəkil, mövqe və ya nəticə hazırlanmaq və ya təhlil olunmaq üçün kənar serverə göndərilmir.',
          'Qısası, hesab yaratmasanız və baza axtarışı düyməsini basmasanız, mövqeləriniz, parametrləriniz və nəticələriniz brauzerinizdən kənara çıxmır. Bizə çatan yeganə şey aşağıda izah olunan anonim ziyarət sayıdır.'
        ]
      },
      {
        title: 'İzləmə kukiləri və reklam yoxdur',
        body: [
          'Reklam kukiləri və arxa planda işləyən izləmə pikselləri yoxdur. ChessViewer brauzerinizdə yalnız işləmək üçün lazım olan yaddaşdan istifadə edir: hər dəfə qayıdanda sıfırdan başlamayasınız deyə tarixçənizi yadda saxlayır.',
          'Saytdan istifadə olunub-olunmadığını bilmək üçün ziyarətləri Cloudflare Web Analytics ilə sayırıq. O, kuki qoymur, brauzer yaddaşından istifadə etmir və sizin rəqəmsal izinizi çıxarmır. Bizə yalnız ümumi rəqəmləri göstərir: məsələn, səhifənin neçə ziyarəti olub və hansı ölkələrdən gəliblər. Qurduğunuz mövqeləri və export etdiklərinizi heç vaxt görmür: paylaşılan linklərdə mövqe ünvanın # işarəsindən sonrakı hissəsindədir, brauzer isə bu hissəni heç bir serverə göndərmir.',
          'Bundan əlavə, öz anonim günlük sayğacımız var. Sayt açılanda brauzeriniz bir boş sorğu göndərir. Serverimiz şəbəkə ünvanınızı hər gün dəyişən təsadüfi açarla geri çevrilməyən koda çevirir. Bu, yalnız sizi iki dəfə saymamaq üçündür. Sayğac ünvanın özünü heç vaxt saxlamır. UTC ilə gecəyarısından az sonra kodlar və həmin günün açarı silinir, yalnız üç dəyər qalır: tarix, ziyarətçi sayı və ziyarət sayı. Heç kimi bir gündən o birinə tanımaq mümkün deyil.'
        ]
      },
      {
        title: 'İstəyə bağlı hesab və bulud sinxronizasiyası',
        body: [
          'Təkrar edək: layihədən istifadə üçün hesab lazım deyil. Hesab yalnız parametrlərin və tarixçənin cihazlar arasında, məsələn, telefonla kompüter arasında sinxronlaşmasını istəsəniz lazımdır. Hesabların mövcud olmasının yeganə səbəbi budur.',
          'Daxil olduqda məlumatlarınız Supabase vasitəsilə buludla sinxronlaşır. Hər cədvəl sətir səviyyəli təhlükəsizliklə qorunur, ona görə başqa istifadəçilər məlumatlarınızı oxuya və ya dəyişə bilmir. Hər bulud xidmətində olduğu kimi, bazanın özünü Supabase işlədir, layihə isə idarə edir.',
          'Unutmayın: əsas nüsxə həmişə brauzerinizdəkidir. Bulud yalnız əlavə rahatlıqdır. Səhifə açıq ikən bağlantı kəsilsə, yerli məlumatlar toxunulmaz qalır və sonra yenidən sinxronlaşır.'
        ]
      },
      {
        title: 'Hesabınız necə qorunur?',
        body: [
          'Giriş və məlumatların saxlanması birbaşa Supabase üzərindən işləyir. Əlavə qoruma üçün hesabınızda iki mərhələli doğrulamanı (2FA) yandıra bilərsiniz. Bunu xüsusilə tövsiyə edirik.'
        ]
      },
      {
        title: 'Kənar bazalarda axtarış',
        body: [
          'Lövhənin altındakı **Axtar** düyməsini basdıqda həmin klassik mövqenin FEN-i ChessViewer-in axtarış xidmətinə göndərilir, o da sizin adınızdan Lichess və ChessDB-yə sorğu verir. Tarixçəniz və hesab məlumatlarınız heç vaxt əlavə olunmur, Fairy şahmat mövqeləri heç vaxt göndərilmir. Sayt arxa planda özbaşına axtarış etmir.',
          'Botların qarşısını almaq üçün axtarışdan əvvəl Cloudflare Turnstile yoxlaması istənilə bilər. Yoxlamanı 24 saat yadda saxlamaq və sorğuların sayını məhdudlaşdırmaq üçün xidmət IP ünvanınızı yalnız birtərəfli heş kimi, brauzerin user agent məlumatı ilə birlikdə saxlayır. İstifadə olunmayan qeydlər 180 gündən sonra silinir. Axtarış həm də brauzerinizdə təsadüfi ID saxlayır. O, yalnız sorğuların sayını məhdudlaşdırmaq üçündür, xidmət onun birtərəfli heşini son axtarışdan sonra təxminən iki gün saxlayır. Axtarış nəticələri lövhə mövqeyinə görə, sizinlə heç bir əlaqə olmadan 7 gün saxlanır. PDB və YACPDB üçün **Aç** sadəcə onların saytını yeni vərəqdə açır.'
        ]
      },
      {
        title: 'Məlumat sizindir, qərar da',
        body: [
          'Yerli məlumatlarınızın ehtiyat nüsxəsini Parametrlərdəki **Məlumatların idarəsi** bölməsindən endirə, istədiyiniz vaxt bərpa edə və ya bir kliklə tamamilə silə bilərsiniz. Saxlanmış mühərrik nəticələri keşdir: məlumatlarınızla birlikdə silinir, amma ehtiyat nüsxəyə düşmür. Hesabınızı və bütün bulud məlumatlarınızı birdəfəlik silmək üçün Parametrlərdə **Hesabı sil** düyməsindən istifadə edin və ya {email} ünvanına yazın, biz silək.'
        ]
      }
    ]
  },
  thanks: {
    body: [
      'ChessViewer açıq mənbə ilə qurulub və qarşılığında açıq mənbəyə dəstək olmağa çalışır. Aşağıdakı layihələr, alətlər və icmalar olmasaydı, o da olmazdı. Onları yaradan və yaşadan hər kəsə təşəkkür edirik.',
      'İnterfeys {typescript} ilə yazılmış {preact} tətbiqidir, {vite} ilə yığılır, üslubları {sass} ilədir. Səhifələr arasında keçid öz kiçik sistemimizlə işləyir, keçid effektləri isə sadə CSS ilə əllə yazılıb. Lövhədə fiquru götürüb istədiyiniz yerə qoymaq {pointerEvents} üzərində qurulmuş öz sürükləmə sistemimizlə işləyir.',
      'Uzun siyahılar (məsələn, FEN tarixçəniz) brauzeri dondurmadan rəvan sürüşsün deyə {intersectionObserver} üzərində öz sistemimizi qurmuşuq. Saytdakı ikonlar {lucide} layihəsindəndir, iki mərhələli doğrulamanın (2FA) QR kodlarını öz kodumuz çəkir. Hesablar, giriş və bulud sinxronizasiyası {supabase} üzərindədir.',
      'Açıq səhifələr {puppeteer} ilə əvvəlcədən hazırlanır və {cloudflare} vasitəsilə verilir. ZIP fayllarını brauzerinizdə öz kodumuz yığır, öz serverində qurmaq istəyənlər üçün {docker} və {nginx} qalır. Mövqe bazasında axtarış {lichess} və {chessdb} tərəfindən yayılan açıq şahmat məlumatları, {pdb} və {yacpdb} məsələ topluları olmadan mümkün olmazdı.',
      'Kompüter təhlili {stockfish}, {stockfishJs}, {popeye} müəllifləri və {emscripten} sayəsində mümkündür. Fiqur rəsmləri {lichessPieces} toplusundan və onun ayrı-ayrı rəssamlarındandır. İnterfeys {inter} şriftindən, gediş yazılışı isə Google-un Noto Sans şrifti və {pgn4web} şahmat fiqurları əsasında qurulmuş Lichess fiqur şriftindən istifadə edir. Müəlliflər, lisenziyalar və mənbə linkləri [üçüncü tərəf bildirişlərində](/licenses/README.md) və [fiqur dəstlərinin müəlliflik siyahısında](/piece/ATTRIBUTION.md) verilib.',
      '{repository} layihəsinin formalaşmasına kömək edən açıq mənbə töhfəçilərinə, o cümlədən {vektorhub}, {yu102118} və {iccccccccccccc} istifadəçilərinə xüsusi təşəkkür. Onların əməyi kod bazasını və icmanı birbaşa yaxşılaşdırıb.',
      'Sonda xəta bildirən, təklif verən, kodla töhfə verən və sadəcə ChessViewer-dən istifadə edən hər kəsə təşəkkür edirik. Layihə ətrafındakı icma sayəsində daha yaxşıdır.'
    ]
  },
  changelog: {
    lead: 'ChessViewer-dəki bütün mühüm dəyişikliklər birbaşa [CHANGELOG.md]({changelog}) faylından götürülüb və aylar üzrə qruplaşdırılıb. İndiyədək {count} dəyişiklik var. Versiya nömrələri yoxdur: hər tam ay ayrıca buraxılışdır. Bütün [commit-lərə GitHub-da]({commits}) baxın.',
    features: 'Yeniliklər',
    fixes: 'Xəta düzəlişləri',
    performance: 'Performans',
    reverts: 'Geri qaytarmalar',
    closes: 'bağlayır:',
    years: 'Dəyişikliklərin illəri',
    newer: 'Daha yeni',
    older: 'Daha köhnə'
  }
};
