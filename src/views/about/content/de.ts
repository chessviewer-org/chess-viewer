import type { AboutText } from '@/views/about/aboutText';

export const aboutText: AboutText = {
  page: {
    title: 'Über ChessViewer',
    content: 'Inhalt des Bereichs',
    sections: 'Bereiche von „Über“',
    loading: 'Änderungsprotokoll wird geladen …',
    groups: { project: 'Projekt', help: 'Hilfe', community: 'Community' },
    tabs: {
      about: 'Über ChessViewer',
      changelog: 'Änderungen',
      privacy: 'Datenschutz',
      faq: 'FAQ',
      contact: 'Kontakt',
      contribute: 'Mitmachen',
      donate: 'Spenden',
      thanks: 'Danke'
    }
  },
  about: {
    lead: 'ChessViewer ist ein kostenloses Werkzeug, mit dem du orthodoxe Stellungen und Märchenschach aufbaust und in hochwertige Bilder für Druck und Bildschirm oder in LaTeX für ein Buch verwandelst. Stelle die Figuren auf, wähle einen Stil und lade das Diagramm herunter. Keine Installation, keine Anmeldung: Alles läuft im Browser.',
    why: {
      title: 'Warum gibt es das?',
      body: [
        'Du brauchst ein sauberes Schachdiagramm für ein Buch, einen Artikel, ein YouTube-Video oder ein Arbeitsblatt? Genau dafür ist ChessViewer da: Es macht aus deiner Stellung ein möglichst scharfes, klares Diagramm. Zum Prüfen analysiert Stockfish orthodoxe Stellungen und Popeye löst Märchenschachprobleme, beides in deinem Browser. Eine Partie gegen dich spielt es nicht.',
        'Und es ist völlig kostenlos: keine nervige Werbung, kein Tracking im Hintergrund, keine „Upgrade auf Premium“-Fenster.'
      ]
    },
    audience: {
      title: 'Für wen ist es?',
      items: [
        '**Lehrkräfte und Trainer:** erstellen Arbeitsblätter oder Folien.',
        '**Autoren und Blogger:** fügen Artikeln und Büchern Bilder in Druckqualität (hohe DPI) hinzu.',
        '**YouTuber und Streamer:** gestalten Brettbilder für Vorschaubilder.',
        '**Problemkomponisten:** bauen Märchenschachprobleme mit Popeye-Figuren und -Bedingungen, prüfen sie mit dem Löser und bereiten sie für den Druck vor.',
        '**Entwickler:** machen aus einem FEN-Text ohne Umwege ein Bild.'
      ]
    },
    features: {
      title: 'Was kannst du damit tun?',
      items: [
        '**Einfache Bedienung.** Nimm eine Figur und setze sie auf das gewünschte Feld. Drehe das Brett, blende Koordinaten ein oder aus: Alles funktioniert wie erwartet.',
        '**FEN-Unterstützung.** Du hast schon eine FEN? Füge sie ein und das Brett ändert sich sofort. Stimmt etwas nicht, meldet ChessViewer es vor dem Export.',
        '**Echte Qualität.** [Exportiere ein Diagramm](/export) als PNG, JPEG oder SVG, mit bis zu 1200 DPI wie in der Druckerei.',
        '**Stapelexport.** Du brauchst mehrere Stellungen für ein Arbeitsblatt oder einen Artikel? Füge bis zu 10 FENs in den [Stapelexport](/advanced-fen) ein und lade alle Bilder als ein ZIP herunter.',
        '**Märchenschach.** Neutrale und gedrehte Figuren, 162 benannte Popeye-Figuren, alle Bedingungen und Optionen, Import und Export von Popeye-Dateien und Popeye 4.103 zum Lösen.',
        '**LaTeX-Studio.** Verwandle bis zu 100 Stellungen in LaTeX für Bücher und Hefte, mit Autoren, Forderungen und Lösungen.',
        '**Computeranalyse.** Stockfish 18 oder 19 für orthodoxe Stellungen, mit Kandidatenvarianten und Zugbaum; gerechnet wird nur auf deinem Gerät.',
        '**Dein Stil.** Passe Brettfarben und Figuren an dein Vorhaben an.',
        '**Automatisches Speichern.** Deine Arbeit geht nicht verloren: Stellungen landen im Verlauf auf diesem Gerät. Suche sie, vergib Tags, merke sie als Favoriten und mach jederzeit weiter.',
        '**Datenbanksuche.** Kam eine Stellung schon einmal vor? Prüfe orthodoxe Stellungen mit einem Klick bei Lichess und ChessDB oder öffne eine ausgefüllte Suche bei PDB und YACPDB (beide verlangen eine Anmeldung auf ihrer Seite).'
      ]
    },
    account: {
      title: 'Muss ich mich registrieren?',
      body: [
        'Nein. Öffne die Seite und leg los; alles bleibt in deinem Browser. Mit einem Konto werden Stellungen und Einstellungen zwischen Handy und Computer synchronisiert. Deine Daten sind in der Datenbank zeilenweise geschützt: Nur dein Konto kann deine Zeilen lesen. Für mehr Sicherheit kannst du die Zwei-Faktor-Authentifizierung einschalten.'
      ]
    },
    idea: {
      title: 'Die Idee dahinter',
      body: [
        'ChessViewer entstand für eine einzige Person: um schnell ein ordentliches Schachdiagramm zu erstellen, ohne Kampf mit Bildbearbeitung und ohne für überladene Software zu bezahlen. Andere brauchten dasselbe, also wurde der Code geöffnet und für alle bereitgestellt.',
        'Dahinter steht weder eine Firma noch ein Investor. Deine Daten werden nicht verkauft, es gibt keine Tracking-Cookies und nichts kostet Geld. Der gesamte Code liegt auf GitHub: Lies ihn, starte ihn lokal oder schick einen Beitrag.'
      ]
    },
    glance: {
      title: 'Auf einen Blick',
      license: 'Lizenz',
      source: 'Quellcode',
      account: 'Konto und Synchronisierung',
      accountValue: 'Freiwillig: deine Daten, dein Browser'
    }
  },
  contact: {
    lead: 'Wenn du uns etwas zum Projekt mitteilen willst, macht der richtige Kanal es uns beiden leichter. Kurz: GitHub für Technisches, das auch anderen nützt, und E-Mail für alles, was nur dich betrifft.',
    bug: {
      title: 'Einen Fehler gefunden oder eine Idee?',
      body: [
        'Etwas funktioniert nicht oder du denkst „toll wäre, wenn es auch X könnte“? Am besten eröffnest du ein Issue auf GitHub. Nenne bei einem Fehler deinen Browser und beschreibe Schritt für Schritt, wie er auftrat. Je mehr Details, desto schneller können wir ihn beheben.'
      ],
      action: 'GitHub-Issue eröffnen'
    },
    question: {
      title: 'Eine Frage oder ein Thema zur Diskussion?',
      body: [
        'Für allgemeine Fragen und Gedanken, die keine Fehler sind, etwa „Wie mache ich das?“ oder „Wie wäre es mit dieser Funktion?“, passt GitHub Discussions besser. Es ist ein offenes Forum: Deine Frage und die Antwort helfen später anderen mit demselben Anliegen.'
      ],
      action: 'Diskussion starten'
    },
    email: {
      title: 'Für Persönliches (E-Mail)',
      body: [
        'Wenn etwas nur dich betrifft, etwa ein Kontoproblem, ein Löschwunsch oder etwas Persönliches, das nicht öffentlich sein soll, schreib uns direkt eine E-Mail. Wir lesen und antworten so schnell wie möglich.'
      ]
    },
    security: {
      title: 'Eine ernste Sicherheitslücke gefunden?',
      body: [
        'Wenn du eine ernste Sicherheitslücke gefunden hast, veröffentliche sie bitte nirgends, auch nicht auf GitHub. Wir müssen sie beheben, bevor jemand sie ausnutzt. Schick Sicherheitsmeldungen direkt an unsere E-Mail-Adresse; wir nehmen sie sehr ernst und handeln so schnell wie möglich.'
      ],
      action: 'Vertraulich per E-Mail melden'
    }
  },
  contribute: {
    lead: 'ChessViewer ist vollständig quelloffen und entsteht öffentlich. Der Code liegt auf GitHub: Jeder kann ihn lesen, auf dem eigenen Rechner starten und verbessern. Wenn du schon immer an einem echten Projekt mitarbeiten wolltest, das wirklich genutzt wird, ist das ein guter Einstieg.',
    tech: {
      title: 'Die Technik (Quellcode)',
      body: [
        'Die Architektur ist einfach und modern: Preact und TypeScript, gebündelt mit Vite, gestaltet mit Sass. Anmeldung und Synchronisierung übernimmt Supabase. Der Code ist so klar dokumentiert, dass du dich schnell zurechtfindest.',
        'Du kannst das Projekt klonen und mit einem einzigen Befehl lokal starten. Keine Kernfunktion, auch nicht das Schachbrett, braucht einen geheimen API-Schlüssel. Supabase-Schlüssel sind nur für Anmeldung und Cloud nötig, und selbst die sind freiwillig.'
      ],
      source: 'Quellcode auf GitHub ansehen',
      docs: 'Dokumentation lesen'
    },
    license: {
      title: 'Lizenz',
      body: [
        'Der Anwendungscode von ChessViewer steht unter der **{license}**. Kurz gesagt darfst du ihn frei nutzen, untersuchen, ändern und weitergeben; betreibst du aber eine geänderte Fassung, musst du deren Quellcode unter derselben Lizenz verfügbar machen.',
        'Für mitgelieferte Engines, Schriften, Symbole und Figurenbilder gelten eigene Bedingungen. Siehe die [Lizenzen Dritter](/licenses/README.md).'
      ],
      action: 'Lizenz lesen'
    },
    help: {
      title: 'So kannst du helfen',
      code: '**Code schreiben.** Sieh dir die offenen Issues an, such dir etwas aus und eröffne einen Pull Request. Der Leitfaden erklärt die lokale Einrichtung und die Regeln im Code. Erste Beiträge sind willkommen; dafür gibt es entsprechend markierte Issues.',
      bugs: '**Fehler melden.** Ein klarer, nachvollziehbarer Fehlerbericht gehört zum Nützlichsten, was du tun kannst. Nenne Browser, Vorgehen, Erwartung und Ergebnis. Bildschirmfotos helfen.',
      docs: '**Dokumentation verbessern.** Ist etwas unklar, fehlt oder falsch, dann korrigiere es. Kleine Verbesserungen summieren sich und helfen allen, die nach dir kommen.',
      share:
        '**Weitersagen.** Hat dir ChessViewer Zeit gespart, erzähl davon: einem Trainer, einer Schachbloggerin oder einer Lehrkraft, die Arbeitsblätter erstellt. So wachsen kleine quelloffene Werkzeuge.',
      guide: 'Leitfaden für Beiträge',
      issues: 'Offene Issues ansehen'
    }
  },
  donate: {
    lead: 'Das Wichtigste zuerst: ChessViewer ist völlig kostenlos und bleibt es. Keine Werbung, kein „Premium“-Abo, keine Funktion hinter einer Bezahlschranke. Hat dir das Werkzeug Zeit gespart und möchtest du das Projekt unterstützen, freuen wir uns sehr. Nötig oder erwartet ist es nie.',
    why: {
      title: 'Warum nehmen wir Spenden an?',
      body: [
        'Ganz offen: Derzeit zahlen wir nur die Domain aus eigener Tasche, alles andere läuft in kostenlosen Tarifen. Wächst das Projekt, wird der freie Umfang unserer Datenbank irgendwann ausgeschöpft sein und wir müssen in einen bezahlten Tarif wechseln. Jede kleine Spende hilft, die heutigen Domainkosten und die künftigen Kosten für Datenbank und Server zu decken.'
      ]
    },
    crypto: {
      title: 'Mit Kryptowährung spenden',
      body: [
        'Wähle vor dem Senden das passende Netzwerk und prüfe die Adresse.'
      ],
      copy: '{wallet}-Wallet-Adresse kopieren',
      copyLabel: '{wallet}-Wallet-Adresse in die Zwischenablage kopieren',
      copied: '{wallet}-Wallet-Adresse kopiert',
      failed: 'Adresse konnte nicht kopiert werden'
    },
    other: {
      title: 'Kostenlose Wege zu helfen',
      body: [
        'Geld ist nicht der einzige Weg. Code, gute Fehlerberichte, eine bessere Dokumentation und Empfehlungen an andere Schachspieler bewirken wirklich etwas.'
      ],
      code: 'Mach auf GitHub mit.',
      share: 'Teile ChessViewer mit Menschen, die Schachdiagramme erstellen.',
      action: 'Projekt auf GitHub ansehen'
    }
  },
  faq: {
    title: 'Häufige Fragen',
    lead: 'Antworten auf die häufigsten Fragen zu ChessViewer. Ist deine nicht dabei, frag in den [GitHub Issues]({issues}) oder schreib an {email}.',
    items: [
      {
        q: 'Was macht ChessViewer eigentlich?',
        a: 'Baue eine Schachstellung auf, gestalte sie und exportiere sie für Druck oder Bildschirm. Du kannst auch orthodoxe Stellungen mit Stockfish analysieren oder Märchenschachprobleme mit Popeye lösen, direkt im Browser.'
      },
      {
        q: 'Muss ich mich registrieren?',
        a: 'Nein. Alle Funktionen arbeiten ohne Konto. Deine Stellungen, dein Suchverlauf und deine Stileinstellungen werden auf deinem eigenen Gerät (im Browser) gespeichert. Ein Konto brauchst du nur, wenn du dieselben Daten auf mehreren Geräten haben willst, etwa auf Computer und Handy.'
      },
      {
        q: 'Ist es wirklich völlig kostenlos?',
        a: 'Ja, durch und durch. Keine „Testversion“, keine „Premium-Funktion“, keine Werbung auf dem Bildschirm. Jede Funktion ist für alle kostenlos. ChessViewer ist quelloffen und der ganze Code liegt auf GitHub.'
      },
      {
        q: 'In welchen Formaten und Größen kann ich Bilder herunterladen?',
        a: 'PNG, JPEG und SVG. Bei PNG und JPEG kannst du die Druckgröße in Zentimetern festlegen und die Qualität auf bis zu 1200 DPI erhöhen, wie in der Druckerei. So ist dein Diagramm auf Bildschirm und Papier gestochen scharf. Statt es herunterzuladen, kannst du es auch direkt in die Zwischenablage kopieren.'
      },
      {
        q: 'Wie bringe ich eine Stellung aufs Brett?',
        a: 'Zwei einfache Wege: Zieh Figuren aus der Palette aufs Brett oder füge eine vorhandene FEN in das Feld ein. ChessViewer prüft sie beim Einfügen und zeigt die Stellung, sobald sie gültig ist; stimmt etwas nicht, sagt es dir, was.'
      },
      {
        q: 'Kann ich mehrere Stellungen auf einmal herunterladen (Stapelexport)?',
        a: 'Ja! Dafür gibt es die Seite Advanced. Füge bis zu 10 FENs ein, wähle einen Stil und du erhältst alle Bilder in einer ZIP-Datei. Den ganzen Stapel kannst du auch für ein Buch oder einen Kurs ans LaTeX-Studio senden.'
      },
      {
        q: 'Darf ich die Bilder kommerziell nutzen?',
        a: 'ChessViewer und alle Funktionen sind kostenlos. Stellung und Anmerkungen gehören dir; exportierte Bilder enthalten aber auch Figurenbilder mit eigenen Bedingungen. CC BY 4.0 erlaubt kommerzielle Nutzung mit Namensnennung. CC BY-NC-SA 4.0 erlaubt nichtkommerzielle Nutzung, für kommerzielle brauchst du eine gesonderte Erlaubnis. Prüfe vor der Veröffentlichung die [Lizenzen der Figurensätze](/piece/ATTRIBUTION.md).'
      },
      {
        q: 'Warum wird die Seite bei sehr großen Bildern langsam?',
        a: 'Ein Bild mit 1200 DPI ist eine aufwendige Berechnung, die viel Arbeitsspeicher (RAM) und Prozessorleistung verlangt. Der Export pausiert zwischen den Schritten, damit die Seite reagiert, und du kannst ihn anhalten oder abbrechen; große Bilder dauern trotzdem etwas. Hat dein Browser Mühe, verringere Qualität oder Brettgröße um eine Stufe.'
      },
      {
        q: 'Welche Browser werden unterstützt?',
        a: 'Aktuelle Versionen von Chrome, Edge, Firefox und Safari. Safari und Handys begrenzen die Größe der Bildfläche, deshalb werden sehr große Exporte dort passend verkleinert; für anspruchsvolle Druckaufträge bieten Chrome, Edge oder Firefox am Computer den meisten Spielraum.'
      },
      {
        q: 'Kann ich ChessViewer als App auf Computer oder Handy installieren?',
        a: 'Nutze in deinem Browser „Zum Startbildschirm hinzufügen“ oder „Seite als App installieren“, falls vorhanden. Zum Laden der Seite brauchst du Internet; Diagramme werden lokal im Browser bearbeitet.'
      },
      {
        q: 'Was ist eine FEN?',
        a: 'FEN (Forsyth-Edwards Notation) ist das Standardformat, das jede Schachstellung in eine kurze Textzeile packt, die Computer und Programme verstehen. Sie hält fest, wo jede Figur steht, wer am Zug ist und einige weitere Details. Eine Stellung sieht etwa so aus: `rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1`. Alle Schachseiten und Datenbanken unterstützen das FEN-Format.'
      }
    ]
  },
  privacy: {
    lead: 'ChessViewer beruht auf einer einfachen, transparenten Idee: Deine persönlichen Daten und was du hier tust, gehen uns nichts an. Alles geschieht in deinem Browser. Es gibt keine Werbung, keine Tracking-Cookies und keine Werbepixel. Ohne Konto bleiben deine Stellungen auf deinem Gerät; die einzige Ausnahme ist eine Datenbanksuche, die du selbst startest.',
    cards: [
      {
        title: 'Was bleibt auf deinem Gerät (lokal)?',
        body: [
          'Deine Stellungen, Zugbäume, Favoriten, Brettfarben und Stileinstellungen liegen im lokalen Speicher deines Browsers. FEN-Verlauf und gespeicherte Engine-Ergebnisse liegen in seiner IndexedDB. Bearbeitung, Export und Computeranalyse laufen auf deinem Gerät; kein Bild, keine Stellung und kein Ergebnis wird zum Rendern oder Analysieren an einen fremden Server gesendet.',
          'Kurz: Solange du kein Konto anlegst und keine Datenbanksuche startest, bleiben deine Stellungen, Einstellungen und Ergebnisse in deinem Browser. Wir erhalten nur die unten beschriebene anonyme Besuchszählung.'
        ]
      },
      {
        title: 'Keine Tracking-Cookies, keine Werbung',
        body: [
          'Es gibt keine Werbe-Cookies und keine Tracking-Pixel im Hintergrund. ChessViewer nutzt den Browserspeicher nur für die Funktion: Es merkt sich deinen Verlauf, damit du nicht jedes Mal von vorn beginnst.',
          'Um zu wissen, ob die Seite genutzt wird, zählen wir Besuche mit Cloudflare Web Analytics. Es setzt keine Cookies, nutzt deinen Browserspeicher nicht und erstellt keinen Fingerabdruck. Wir sehen nur Summen, etwa wie viele Besuche eine Seite hatte und aus welchen Ländern. Deine Stellungen und Exporte sieht es nie: Geteilte Links halten die Stellung hinter dem # in der Adresse, und diesen Teil sendet dein Browser an keinen Server.',
          'Zusätzlich führen wir eine eigene anonyme Tageszählung. Beim Öffnen der Seite sendet dein Browser eine einzige leere Anfrage. Unser Server wandelt deine Netzwerkadresse mit einem zufälligen Schlüssel, der täglich wechselt, in einen nicht umkehrbaren Code um – nur damit du nicht doppelt gezählt wirst. Die Adresse selbst speichert der Zähler nie. Kurz nach Mitternacht (UTC) werden die Codes und der Schlüssel des Tages gelöscht, und es bleiben nur drei Werte: Datum, Zahl der Besucher und Zahl der Besuche. Niemand lässt sich am nächsten Tag wiedererkennen.'
        ]
      },
      {
        title: 'Freiwillige Konten und Cloud-Synchronisierung',
        body: [
          'Noch einmal: Du brauchst kein Konto. Es lohnt sich nur, wenn Einstellungen und Verlauf zwischen Geräten synchronisiert werden sollen, etwa vom Handy zum Computer. Das ist der einzige Grund, warum es Konten gibt.',
          'Nach der Anmeldung werden deine Daten über Supabase mit der Cloud synchronisiert. Jede Tabelle ist zeilenweise geschützt, sodass andere Nutzer deine Daten weder lesen noch ändern können. Wie bei jedem gehosteten Dienst betreibt Supabase die Datenbank selbst und das Projekt verwaltet sie.',
          'Die Kopie in deinem Browser ist immer die maßgebliche. Die Cloud ist nur ein zusätzlicher Komfort. Bricht die Verbindung bei geöffneter Seite ab, bleiben deine lokalen Daten erhalten und werden später wieder synchronisiert.'
        ]
      },
      {
        title: 'Wie ist dein Konto geschützt?',
        body: [
          'Anmeldung und Datenspeicherung laufen direkt über Supabase. Für mehr Schutz kannst du die Zwei-Faktor-Authentifizierung (2FA) einschalten; wir empfehlen sie dringend.'
        ]
      },
      {
        title: 'Suche in externen Datenbanken',
        body: [
          'Drückst du **Suchen** unter dem Brett, wird die FEN dieser orthodoxen Stellung an den Suchdienst von ChessViewer gesendet, der für dich Lichess und ChessDB anfragt. Verlauf und Kontodaten sind nie dabei, Märchenschachstellungen werden nie gesendet. Von sich aus sucht die Seite nie im Hintergrund.',
          'Zum Schutz vor Bots kann vor einer Suche eine Prüfung mit Cloudflare Turnstile verlangt werden. Der Dienst speichert deine IP-Adresse nur als Einweg-Hash, zusammen mit dem User-Agent deines Browsers, um die Prüfung 24 Stunden zu merken und die Zahl der Anfragen zu begrenzen; ungenutzte Einträge werden nach 180 Tagen gelöscht. Eine Suche speichert außerdem eine zufällige Kennung in deinem Browser, die nur die Zahl der Anfragen begrenzt; der Dienst bewahrt ihren Einweg-Hash nach deiner letzten Suche etwa zwei Tage auf. Suchergebnisse werden 7 Tage nach Brettstellung zwischengespeichert, ohne Bezug zu dir. **Öffnen** bei PDB und YACPDB öffnet einfach deren Seite in einem neuen Tab.'
        ]
      },
      {
        title: 'Deine Daten, deine Entscheidung',
        body: [
          'Unter **Datenverwaltung** in den Einstellungen kannst du deine lokalen Daten sichern, jederzeit wiederherstellen oder mit einem Klick vollständig löschen. Gespeicherte Engine-Ergebnisse sind ein Zwischenspeicher: Sie werden mit deinen Daten gelöscht, sind aber nicht in der Sicherung. Um Konto und alle Cloud-Daten endgültig zu löschen, nutze **Konto löschen** in den Einstellungen oder schreib an {email}, dann löschen wir sie für dich.'
        ]
      }
    ]
  },
  thanks: {
    body: [
      'ChessViewer ist mit quelloffener Software gebaut und versucht, etwas zurückzugeben. Ohne die folgenden Projekte, Werkzeuge und Communitys gäbe es es nicht. Danke an alle, die sie entwickeln und pflegen.',
      'Die Oberfläche ist eine {preact}-App in {typescript}, gebaut mit {vite} und gestaltet mit {sass}. Für die Seitenwechsel sorgt unser eigener kleiner Router, die Übergänge sind von Hand in reinem CSS geschrieben. Das Greifen und Ablegen der Figuren läuft über unser eigenes Drag-and-drop-System auf Basis der {pointerEvents}.',
      'Damit lange Listen (wie dein FEN-Verlauf) flüssig scrollen, ohne den Browser einzufrieren, nutzen wir ein eigenes System auf Basis des {intersectionObserver}. Die Symbole stammen von {lucide}, die QR-Codes für die Zwei-Faktor-Authentifizierung (2FA) zeichnet unser eigener Code. Konten, Anmeldung und Synchronisierung liegen bei {supabase}.',
      'Öffentliche Seiten werden mit {puppeteer} vorab gerendert und von {cloudflare} ausgeliefert; ZIP-Dateien packt unser eigener Code direkt im Browser, und für den eigenen Server bleibt {docker} mit {nginx}. Die Stellungssuche wäre ohne die offenen Schachdaten von {lichess} und {chessdb} und die Problemsammlungen von {pdb} und {yacpdb} nicht möglich.',
      'Die Computeranalyse verdanken wir {stockfish}, {stockfishJs}, den Autoren von {popeye} und {emscripten}. Die Figurenbilder stammen aus der Sammlung {lichessPieces} und von ihren Künstlern. Die Oberfläche nutzt die Schrift {inter}, die Zugnotation die Lichess-Figurinenschrift aus Googles Noto Sans und den Schachfiguren von {pgn4web}. Urheber, Lizenzen und Quellen stehen in den [Hinweisen zu Drittanbietern](/licenses/README.md) und im [Urhebernachweis der Figurensätze](/piece/ATTRIBUTION.md).',
      'Besonderer Dank gilt allen, die das Projekt {repository} mitgestaltet haben, darunter {vektorhub}, {yu102118} und {iccccccccccccc}: Ihre Arbeit hat Code und Community unmittelbar verbessert.',
      'Und danke an alle, die Fehler melden, Verbesserungen vorschlagen, Code beitragen oder ChessViewer einfach nutzen. Die Community macht das Projekt besser.'
    ]
  },
  changelog: {
    lead: 'Alle wichtigen Änderungen an ChessViewer nach Monaten, direkt aus [CHANGELOG.md]({changelog}). Änderungen bisher: {count}. Es gibt keine Versionsnummern; jeder abgeschlossene Monat ist eine Veröffentlichung. Alle [Commits auf GitHub]({commits}) ansehen.',
    features: 'Neue Funktionen',
    fixes: 'Fehlerbehebungen',
    performance: 'Leistung',
    reverts: 'Zurückgenommen',
    closes: 'schließt',
    years: 'Jahre des Änderungsprotokolls',
    newer: 'Neuer',
    older: 'Älter'
  }
};
