import type { Handbook } from '@/views/docs/handbook';

import {
  EN_PASSANT_POSITION,
  FAIRY_POSITION,
  POPEYE_INPUT,
  START_POSITION
} from './examples';

export const handbook: Handbook = {
  page: {
    title: 'ChessViewer-Handbuch',
    content: 'Dokumentation',
    chapters: 'Kapitel der Dokumentation',
    sequence: 'Seitenfolge',
    previous: 'Vorheriges Kapitel',
    next: 'Nächstes Kapitel',
    readGuide: 'Anleitung zum Editor lesen',
    openEditor: 'Editor öffnen',
    groups: {
      start: 'Erste Schritte',
      compose: 'Komponieren & Veröffentlichen',
      manage: 'Deine Arbeit verwalten',
      reference: 'Referenz'
    },
    search: {
      region: 'Handbuch durchsuchen',
      field: 'Dokumentation durchsuchen',
      hint: 'Handbuch durchsuchen…',
      clear: 'Suche leeren',
      none: 'Keine Treffer. Versuche einen Funktionsnamen wie „Rochade“, „Zwillinge“ oder „DPI“.',
      matches: 'Passende Themen: {count}'
    }
  },
  overview: {
    title: 'Überblick',
    intro:
      'ChessViewer macht aus Schachstellungen druckreife Diagramme. Es deckt orthodoxes Schach, Märchenschach-Kompositionen und LaTeX-Ausgabe für Bücher und Zeitschriften ab. Du kannst ein Diagramm bearbeiten, analysieren und exportieren, ohne Software zu installieren oder ein Konto anzulegen.',
    topics: {
      'first-diagram': {
        title: 'Dein erstes Diagramm',
        body: [
          {
            steps: [
              'Öffne [Standard](/). Füge eine Stellung unter **FEN-Notation** ein oder wähle eine Figur und setze sie auf ein Feld. Hast du nur ein Bild des Diagramms, baue die Stellung mit der Palette nach.',
              'Lege unter **Stellungsdetails** das Zugrecht und besondere Zugrechte fest. Drehe bei Bedarf das Brett und nutze die Brettwerkzeuge, um Felder zu markieren oder Pfeile zu zeichnen.',
              'Wähle **Teilen** für einen Link zur Stellung, **Kopieren** für ein schnelles PNG oder **Herunterladen / Export** für Druckgröße, Brettstil und Dateiformate.',
              'Mit **Speichern** merkst du dir die Stellung als Favorit im Verlauf, mit **Hinzufügen** kommt sie in den Stapel. Für eine Veröffentlichung mit Quellen und Lösungen beginne ein LaTeX-Projekt.'
            ]
          }
        ]
      },
      workspaces: {
        title: 'Arbeitsbereiche',
        body: [
          {
            head: ['Seite', 'Was du erstellst', 'Was du bekommst'],
            rows: [
              [
                '[Standard](/)',
                'Orthodoxe Stellungen aus FEN oder von Hand',
                'PNG, JPEG, SVG, Link zum Teilen'
              ],
              [
                '[Märchenschach-Studio](/fairy-chess)',
                'Neutrale und gedrehte Symbole, 162 benannte Figuren, alle Popeye-Bedingungen und -Optionen, Lösen mit Popeye',
                'PNG, JPEG, SVG mit Legende, Popeye .inp, Olive .olv'
              ],
              [
                '[LaTeX](/latex)',
                'Bis zu 100 Diagramme mit Quellen, Forderungen und Lösungen',
                '.tex für skak, chessboard oder diagram'
              ],
              [
                '[Schachdiagramm exportieren](/export)',
                'Ein druckfertiges Schachdiagramm in deinem Stil',
                'PNG, JPEG, SVG'
              ],
              [
                '[FEN-Stapelexport](/advanced-fen)',
                'Bis zu 10 Stellungen mit gemeinsamem oder eigenem Stil',
                'ZIP mit Bildern, Übergabe an LaTeX'
              ]
            ]
          }
        ]
      },
      'choose-a-workflow': {
        title: 'Die passende Ausgabe wählen',
        body: [
          {
            bullets: [
              '**Einen Zug untersuchen:** Öffne die [Computeranalyse](/docs/engines) und speichere den Stockfish-Zugbaum als PGN.',
              '**Eine Komposition an ein Löseprogramm geben:** Wähle unter **Speichern** Popeye `.inp` oder Olive `.olv`, damit Regeln und Quellenangaben erhalten bleiben.',
              '**Ein Diagramm oder Arbeitsblatt drucken:** Nutze den Bildexport für Dateien oder das LaTeX-Studio für ein bearbeitbares Dokument mit Beschriftungen.',
              '**Deine Arbeit in einen anderen Browser mitnehmen:** Exportiere eine JSON-Sicherung von Verlauf oder Einstellungen und speichere jedes LaTeX-Projekt einzeln.'
            ]
          }
        ]
      },
      'how-your-work-is-stored': {
        title: 'So wird deine Arbeit gespeichert',
        body: [
          'Arbeit im Editor, Einstellungen und aktive Projekte werden in diesem Browser gespeichert. Auch Verlauf, zwischengespeicherte Analysen und die LaTeX-Projektbibliothek liegen im Browserspeicher. Ein anderes Browserprofil, ein privates Fenster, voller Speicher oder das Löschen der Browserdaten kann lokale Arbeit unzugänglich machen. Bewahre von Wichtigem eigene Sicherungen auf.',
          'Ein **freiwilliges Konto** synchronisiert Verlauf und unterstützte Einstellungen. Engine-Analyse und Bilderzeugung laufen auf diesem Gerät. Die Datenbanksuche sendet eine orthodoxe Stellung nur auf deine Anfrage an den gewählten Dienst. Wer einen geteilten Link erhält, sieht die enthaltene Stellung. Was übertragen wird, steht unter [Konto und Synchronisierung](/docs/settings).'
        ]
      },
      'supported-browsers': {
        title: 'Unterstützte Browser',
        body: [
          'ChessViewer ist für aktuelle Desktop- und Mobilbrowser gemacht. Manches hängt vom Browser ab: Ordnerauswahl, Zugriff auf die Zwischenablage und Stockfish mit mehreren Threads können abweichen. Alternativen zum Ziehen findest du unter [Tastatur und Touch](/docs/shortcuts).'
        ]
      },
      'limits-to-know': {
        title: 'Grenzen, die du kennen solltest',
        body: [
          'In den Editoren kannst du Figuren frei setzen. Stockfish und Popeye suchen im Rahmen der eingestellten Zeit und des Speichers; eine gestoppte oder begrenzte Suche wird als unvollständig gekennzeichnet. Ein gedrehtes Symbol ohne benannte Figur hat keine Zugregeln, deshalb kann Popeye damit nicht lösen.'
        ]
      }
    }
  },
  editor: {
    title: 'Standard-Editor',
    intro:
      'Die Seite [Standard](/) macht aus jeder Schachstellung ein Diagramm. Baue die Stellung auf, wähle das Aussehen des Bretts und kopiere, teile oder exportiere sie.',
    topics: {
      'set-up-a-position': {
        title: 'Eine Stellung aufbauen',
        body: [
          {
            steps: [
              '**FEN einfügen**: Setze sie in das FEN-Feld ein. Das Brett aktualisiert sich, sobald die FEN gültig ist; sonst erklärt eine Meldung den Fehler.',
              '**Figuren ziehen**: Ziehe sie aus der weißen oder schwarzen Palette aufs Brett oder klicke erst die Figur und dann ein Feld an. Zum Entfernen dient **Löschen** in den Brettwerkzeugen.',
              '**Tastatur verwenden**: Setze den Fokus auf das Brett, bewege dich mit den Pfeiltasten, nimm und setze eine Figur mit [[Enter]] oder [[Space]] und entferne sie mit [[Delete]].'
            ]
          }
        ]
      },
      'fen-toolbar': {
        title: 'FEN-Leiste',
        body: [
          {
            bullets: [
              '**Einfügen** liest eine FEN aus der Zwischenablage.',
              '**Hinzufügen** legt die Stellung in den Stapel auf der Seite [Erweitert](/advanced-fen) und wird grün. Drücke erneut, um sie wieder herauszunehmen.',
              '**Speichern** speichert die Stellung in deinen Favoriten.',
              '**Zurücksetzen** lädt die Grundstellung, **Leeren** leert das Brett.'
            ]
          }
        ]
      },
      'board-actions': {
        title: 'Brettaktionen',
        body: [
          {
            bullets: [
              '**Rückgängig** und **Wiederholen** gehen durch deine Änderungen: [[Ctrl]] + [[Z]] und [[Ctrl]] + [[Y]].',
              '**Drehen** wendet das Brett, sodass Schwarz unten steht: [[F]].',
              '**Stellungsdetails** legt Zugrecht, Rochaderechte und En-passant-Feld fest. Rückgängig stellt die vorigen Angaben wieder her.',
              '**Kopieren** legt ein PNG des Bretts in die Zwischenablage.',
              '**Teilen** zeigt den Link und die zugrunde liegende Notation. Der Empfänger öffnet die Stellung im passenden Editor; Brettstil, Zeichnungen, Verlauf und Engine-Stand werden nicht übertragen.',
              '**Herunterladen** öffnet die Exportseite mit allen Formaten und Größen.',
              'Koordinaten und Rahmen sind im Editor immer sichtbar. Für das exportierte Diagramm nutze **Koordinaten anzeigen** und **Brettrahmen** auf der Exportseite.'
            ]
          }
        ]
      },
      'board-annotations': {
        title: 'Markierungen, Pfeile und Figurenzähler',
        body: [
          {
            bullets: [
              '**Löschen** entfernt die Figur auf dem gewählten Feld. **Markieren** schaltet die Markierung eines Feldes um. Im Modus **Pfeil** ziehst du vom Start zum Ziel oder wählst beide Felder nacheinander. Wähle dieselben Felder erneut, um den Pfeil zu entfernen. Mit gedrückter rechter Maustaste zeichnest du Pfeile ohne Werkzeugwechsel.',
              '**Markierungen löschen** entfernt alle Markierungen und Pfeile. Stellungstext, Link und **Bild kopieren** enthalten sie nicht. Die Exportseite schon: Lass **Pfeile und Markierungen** aktiviert, um sie in PNG, JPEG und SVG zu drucken. Für LaTeX nutze im LaTeX-Studio das Layout „Kommentiertes Brett“.',
              'Der Zähler in den Brettwerkzeugen zeigt Weiß + Schwarz, dann Neutral, falls vorhanden. Damit lässt sich ein Diagramm mit der gedruckten Steinzahl eines Problems vergleichen.'
            ]
          }
        ]
      },
      'position-actions': {
        title: 'Spiegeln, Drehen, Verschieben und Farben umkehren',
        body: [
          {
            head: ['Werkzeug', 'Wirkung auf die Stellung'],
            rows: [
              [
                'Spiegeln',
                'Spiegelt links–rechts, oben–unten oder an einer Diagonale (a8–h1 oder a1–h8).'
              ],
              [
                'Drehen',
                'Dreht die Stellung um 90° nach links, 180° oder 90° nach rechts.'
              ],
              [
                'Verschieben',
                'Verschiebt die Stellung um ein Feld in eine von acht Richtungen aus Sicht von Weiß. Eine Richtung ist gesperrt, wenn eine Figur oder ein Marker das Brett verlassen würde.'
              ],
              [
                'Farben → Am Platz tauschen',
                'Tauscht Weiß und Schwarz auf ihren Feldern; neutrale Figuren behalten ihre Farbe.'
              ],
              [
                'Farben → Farben umkehren',
                'Spiegelt die Reihen und tauscht die Farben: Eine weiße Figur auf a1 wird schwarz auf a8. Das Zugrecht wechselt.'
              ],
              [
                'Brett drehen',
                'Ändert, welche Seite unten steht. Stellung und Feldnamen bleiben gleich.'
              ]
            ]
          },
          'Umwandlungen der Stellung lassen sich rückgängig machen. Sie löschen Rochade- und En-passant-Rechte; prüfe vor der Analyse die **Stellungsdetails**. Enthält die Komposition Bedingungsparameter oder Zwillinge mit Feldangaben, prüfe danach den Text.'
        ]
      },
      'free-editing-and-legal-moves': {
        title: 'Freies Bearbeiten und regelgerechte Züge',
        body: [
          'Standardmäßig dient das Brett zum Aufbau von Diagrammen, auch von Zwischenstellungen, die im Spiel nicht möglich wären. Regelgerechte orthodoxe Züge in der richtigen Reihenfolge werden als Züge aufgezeichnet. Im freien Modus ändern Züge außer der Reihe oder gegen die Regeln das Diagramm, ohne einen Zug zu verbrauchen.',
          '**Schachregeln erzwingen** beschränkt Standard auf regelgerechte Züge und zeigt die Zielfelder der gewählten Figur. Dieselbe Option steht neben dem Brett und bei geöffneter Computeranalyse in den **Engine-Einstellungen**. Schalte sie für freies Bearbeiten aus. Wie sie bei Popeye wirkt, steht unter [Popeye-Fortsetzungen](/docs/engines).'
        ]
      },
      'keyboard-editing': {
        title: 'Bearbeiten mit der Tastatur',
        body: [
          {
            bullets: [
              '[[1]]–[[6]]: König, Dame, Turm, Läufer, Springer, Bauer. Die gewählte Farbe bleibt erhalten.',
              'Märchenschach: [[7]] Kreis, [[8]] Kreuz, [[9]] Quadrat, [[0]] Dreieck.',
              '[[C]] wechselt zwischen Weiß und Schwarz (im Märchenschach auch Neutral). [[Shift]] + [[C]] wechselt rückwärts.',
              'Märchensymbole: [[R]] dreht im Uhrzeigersinn, [[Shift]] + [[R]] dagegen. Benannte Figuren behalten beim Farbwechsel ihre Identität.',
              'Eine Auswahl setzt den Fokus auf das Brett. Pfeiltasten und [[Enter]] setzen, [[Delete]] entfernt, [[Escape]] bricht ab. In Textfeldern und offenen Menüs wirken die Kürzel nicht.'
            ]
          }
        ]
      },
      'open-a-position-from-a-link': {
        title: 'Eine Stellung per Link öffnen',
        body: [
          'Hänge eine URL-codierte FEN an `#position=` an, und der Editor öffnet sie direkt, zum Beispiel `chessvision.org/#position=…`. Teilen und Verlauf nutzen diese Form. Browser senden diesen Teil nicht mit der HTTP-Anfrage. Wer die vollständige URL hat, kann die Stellung lesen.'
        ]
      },
      'embed-a-board': {
        title: 'Ein Brett in eine Website einbetten',
        body: [
          'Öffne in [Standard](/) oder im [Märchenschach-Studio](/fairy-chess) **Teilen** und wähle unter **In eine Website einbetten** 320, 480 oder 640 px. **Code kopieren** liefert ein `<iframe>` für das HTML eines Blogs oder einer Unterrichtsseite.',
          'Das Brett behält Stellung, Ausrichtung, Feldfarben und Figurensatz vom Zeitpunkt des Kopierens. Um es später zu ändern, kopiere einen neuen Code. Leser können die Figuren nicht ziehen; ein Klick öffnet die Stellung im Editor.',
          'Die Adresse lässt sich auch von Hand schreiben: `chessvision.org/embed?fen=…`, für ein Popeye-Problem `?popeye=…`. Optional sind `orientation` (`white` oder `black`), `light` und `dark` (sechs Hexadezimalziffern ohne `#`) sowie `pieces` (ein Figurensatz wie `cburnett`). Bei einem falschen Wert erscheint statt des Bretts eine Erklärung. Forderung und Bedingungen eines Problems stehen nicht am Brett; sie öffnen sich mit ihm im Editor.',
          'Die eingebettete Seite liest weder Konto noch Verlauf oder Einstellungen des Lesers.'
        ]
      },
      'database-search': {
        title: 'Datenbanksuche',
        body: [
          'Unter dem Brett sucht **Suchen** die Stellung bei Lichess oder ChessDB. Ein Ergebnis lässt sich in einem neuen Tab öffnen. **Öffnen** bei PDB und YACPDB ruft den Anbieter für eine manuelle Suche auf; melde dich dort bei Bedarf an. Die automatische Suche sendet die FEN nur auf Anfrage und kann eine Cloudflare-Turnstile-Prüfung verlangen. Eine Märchenschachstellung lässt sich hier nicht senden.'
        ]
      }
    }
  },
  engines: {
    title: 'Computeranalyse',
    intro:
      'Öffne die Analyse mit dem Computersymbol neben dem Brett. Die Engines laufen in deinem Browser; Stellungen werden an keinen Analyseserver gesendet. Mit dem Schalter im Panel hältst du die Suche an oder setzt sie fort. Ergebnisse werden auf deinem Gerät gespeichert und überstehen Neuladen und Schließen.',
    topics: {
      'standard-chess-stockfish': {
        title: 'Orthodoxes Schach · Stockfish',
        body: [
          {
            bullets: [
              'Wähle in den **Engine-Einstellungen** Stockfish 18 oder 19 Lite. Die Bewertung gilt aus Sicht von Weiß. Während der Suche siehst du Tiefe und Kandidatenvarianten.',
              'Stelle Suchzeit, Speicher, Threads und Zahl der Varianten ein. Mehrere Threads brauchen eine „cross-origin isolated“ Seite; sonst läuft die Version mit einem Thread.',
              'Fahre über einen Zug, um die Stellung vorab zu sehen. Wähle ihn, um ihn auf dem Brett zu spielen. Das Zielsymbol lässt Stockfish die gegnerische Drohung untersuchen. Kandidatenvarianten lassen sich aufklappen.'
            ]
          }
        ]
      },
      'fairy-chess-popeye': {
        title: 'Märchenschach · Popeye',
        body: [
          {
            bullets: [
              'Das [Märchenschach-Studio](/fairy-chess) löst Forderung, Bedingungen und Optionen aus dem Tab **Problem** mit Popeye 4.103. Das Ergebnis ist eine Zahl von Lösungen, keine Stockfish-Bewertung.',
              'Stelle Suchzeit, Speicher, sichtbare Lösungen (1–5), Drohungen und Verteidigungsvarianten ein. Blättere mit den Pfeilen unter der Liste durch die übrigen. Klappe eine Lösung auf, um ihre Züge zu sehen; fahre darüber für eine Vorschau auf einem kleinen Brett oder wähle einen Zug für das Hauptbrett.',
              'Benannte Märchenfiguren und Bedingungen folgen Notation und Regeln von Popeye. Ein unbenanntes Symbol nur zu drehen, legt seine Gangart nicht fest. Eine zeitlich begrenzte Suche findet womöglich nur einen Teil der Lösungen.'
            ]
          }
        ]
      },
      'settings-reference': {
        title: 'Engine-Einstellungen und Standardwerte',
        body: [
          {
            head: ['Einstellung', 'Stockfish', 'Popeye'],
            rows: [
              [
                'Suchzeit',
                '5 Sekunden bis 10 Minuten; Standard 10 Sekunden.',
                'Gleiche Auswahl; Standard 30 Sekunden.'
              ],
              [
                'Speicher',
                '16, 32, 64, 128 oder 256 MB Hash; Standard je nach Gerät.',
                '16, 32, 64 oder 128 MB; Standard 32 MB.'
              ],
              [
                'Ergebnisse',
                '1–3 Kandidatenvarianten; Standard 3.',
                'Alle Lösungen jedes Zwillings, ohne Obergrenze. Drohungen und Verteidigungsvarianten sind standardmäßig an.'
              ],
              [
                'Threads',
                'Höchstens acht oder so viele, wie das Gerät Kerne hat, auf einer isolierten Seite; sonst ein Thread.',
                'Threadzahl nicht einstellbar.'
              ],
              [
                'Modell',
                '18 Lite ist Standard; 19 Lite ist ebenfalls verfügbar.',
                'Popeye 4.103.'
              ]
            ]
          },
          'Wähle beim Ausprobieren kurze Läufe oder wenige Varianten. Für eine gründlichere Suche erhöhe die Zeit; mehr Zeit macht ein begrenztes Ergebnis nicht zum Beweis der Vollständigkeit.'
        ]
      },
      'search-lifecycle': {
        title: 'Analyse anhalten, wieder öffnen und wiederverwenden',
        body: [
          {
            bullets: [
              'Beim ersten Mal wird die Engine vor der Suche geladen. Der Schalter oder das Schließen des Panels stoppt die Berechnung und behält die letzten Ergebnisse. Öffne es erneut, um eine unterbrochene Analyse fortzusetzen; das vorige Ergebnis bleibt sichtbar.',
              'Ergebnisse gehören zu der Stellung und den Einstellungen, mit denen sie entstanden. Jede Änderung kann eine neue Suche auslösen. Kehrst du zu einer abgeschlossenen Anfrage zurück, wird das Ergebnis wiederverwendet; eine andere Stellung übernimmt nie eine fremde Bewertung.',
              'Bis zu 80 Stellungen je Engine werden auf diesem Gerät gespeichert. Der Zugbaum wird je Editor getrennt gespeichert und ist unabhängig vom FEN-Verlauf. Er behält bis zu 1000 Stellungen; danach entfallen zuerst die ältesten Nebenvarianten. Zwischengespeicherte Bewertungen löschst du unter [Einstellungen → Datenverwaltung](/settings?tab=data).'
            ]
          }
        ]
      },
      'move-tree': {
        title: 'Zugbaum, Zweige und Annotationen',
        body: [
          {
            bullets: [
              'Ein Klick auf einen Engine-Zug übernimmt die Fortsetzung nur bis zum gewählten Halbzug. Die Vorschau beim Darüberfahren ändert das Brett nie. Bei offenem Panel bewegst du dich mit den Tasten für Anfang, zurück, weiter und Ende durch den Baum. „Weiter“ folgt dem ersten Zweig, „Ende“ der Hauptvariante.',
              'Klicke einen Zug im Baum rechts an oder drücke [[Shift]] + [[F10]]. Beginne eine andere Variante ab der vorigen Stellung, werte einen Zweig auf oder setze bzw. entferne `!`, `?`, `!!`, `??`, `!?` oder `?!`.',
              'Lösche den Zug samt Fortsetzungen, die Züge danach oder die Züge davor. Letzteres macht die Stellung zum neuen Ausgangspunkt und behält ihre Fortsetzungen. **Letzte Bearbeitung wiederherstellen** nimmt die letzte Änderung am Baum zurück, bis du einen weiteren Zug spielst.',
              'Freies Setzen, Entfernen und Umwandeln sind Stellungsänderungen und stehen getrennt von den nummerierten Zügen. Nur gespielte Engine-Fortsetzungen kommen in den Baum; Kandidatenvarianten können sich ändern, ohne ihn zu berühren.'
            ]
          }
        ]
      },
      'fairy-continuations': {
        title: 'Popeye-Fortsetzungen und Grenzen des Lösers',
        body: [
          'Beim regelgerechten Märchenschach stammen die Züge aus den von Popeye aufgezeichneten Lösungen, einschließlich Schlagfällen, Wiedergeburten und anderer mehrstufiger Effekte. Haben mehrere Züge dasselbe Start- und Zielfeld, wähle im Dialog die gewünschte Fortsetzung. Lass die Regeln aus, um das Diagramm frei zu ändern.',
          'Zwillinge haben eigene Bezeichnungen. Das Zeitlimit oder ein Abbruch können Lösungen unentdeckt lassen. Ein Lauf endet auch nach 16.384 aufgezeichneten Stellungen oder 512 KB Ausgabe und behält die gefundenen Lösungen; schränke die Forderung ein, um den Rest zu sehen.'
        ]
      },
      'variations-and-download': {
        title: 'Varianten und Download',
        body: [
          {
            bullets: [
              'Klicke einen Zug rechts an und wähle **Neue Variantenzeile**. Das Brett kehrt zur Stellung vor diesem Zug zurück, und im Verlauf erscheint eine leere Zeile. Spiele einen Zug, um sie zu füllen, oder schließe sie wieder.',
              'Das Downloadsymbol speichert deine Analyse. Stockfish erzeugt eine PGN-Datei für andere Schachprogramme mit Varianten, Annotationen und den Engine-Varianten der aktuellen Stellung. Popeye erzeugt eine Textdatei mit Stellung, Forderung und gespeicherter Ausgabe.'
            ]
          }
        ]
      },
      'engine-licenses-and-source': {
        title: 'Lizenzen und Quellcode der Engines',
        body: [
          'Die Engines haben eigene Lizenzen und eigenen Quellcode. Lies den [Stockfish-Hinweis](/licenses/stockfish/NOTICE.txt), den [Popeye-Hinweis](/licenses/popeye/NOTICE.txt) und die [Lizenzen Dritter](/licenses/README.md). Popeye darf nur vollständig weitergegeben werden, deshalb liegt das komplette Quellarchiv beim Hinweis.'
        ]
      }
    }
  },
  'fairy-chess': {
    title: 'Märchenschach-Studio',
    intro:
      'Das [Märchenschach-Studio](/fairy-chess) erstellt Kompositionsdiagramme mit neutralen und gedrehten Figuren, 162 benannten Figuren aus dem Popeye-Katalog, Forderungen, Bedingungen und Optionen und löst sie mit Popeye 4.103. Der Tab **Diagramm** hat Brett, Werkzeuge und Export des Standardeditors; der Tab **Problem** enthält Forderung, Bedingungen, Optionen und Quellenangaben.',
    topics: {
      'symbols-tab': {
        title: 'Tab „Symbole“',
        body: [
          {
            bullets: [
              'Die erste Seite zeigt die Reihen **Weiß und Schwarz**, die zweite **neutrale** Figuren und **Marker**. Blättere mit den Punkten, den Pfeiltasten oder durch Wischen auf dem Handy. Jede Farbreihe hat sechs orthodoxe Formen. Eine neutrale Figur gehört beiden Seiten und ist halb weiß, halb schwarz.',
              'Der **Drehschalter** (0°, 90°, 180°, 270°) dreht alle Symbole der Palette. Üblicherweise ist eine umgedrehte Dame ein Grashüpfer und ein umgedrehter Springer ein Nachtreiter; andere Bedeutungen gehören in Forderung oder Legende.',
              '**Marker** kennzeichnen Felder mit Kreis, Kreuz, Quadrat, Dreieck, Stern oder Damestein. Weiß, Schwarz oder Neutral wählst du neben der Seitensteuerung.',
              'Ziehe ein Symbol aufs Brett oder klicke erst das Symbol und dann ein Feld an.'
            ]
          }
        ]
      },
      'named-pieces-tab': {
        title: 'Tab „Benannte Figuren“',
        body: [
          {
            bullets: [
              'Der Katalog enthält die 162 Figuren des englischen Popeye-Handbuchs samt den sechs orthodoxen, als Buchstabenscheiben in zwei Reihen je Seite. Blättere mit den Punkten, den Pfeilen oder durch Wischen.',
              'Der Schalter **Weiß / Schwarz / Neutral** bestimmt die Farbe der gesetzten Figuren.',
              'Der Familienfilter grenzt den Katalog auf Springer, Reiter, Hüpfer und andere Gruppen ein. Die Gruppen sind eine Einteilung von ChessViewer zum Stöbern.',
              '**Suchen** findet eine Figur nach Name oder Popeye-Kürzel, etwa `G` für Grasshopper oder `N` für Nightrider.',
              '**Attribute** schaltet jedes der 20 Popeye-Attribute um, etwa Royal, Chameleon, Kamikaze oder Paralysing. Figuren, die währenddessen gesetzt werden, tragen das Attribut.',
              'Figuren mit üblichem Diagrammzeichen werden damit gezeichnet; die übrigen erscheinen als Buchstabenkürzel und werden in der gedruckten Legende erklärt. Zwei Figuren mit gleichem Zeichen bleiben in Verlauf, Rückgängig und Export verschieden.'
            ]
          }
        ]
      },
      'fairy-fen': {
        title: 'Fairy FEN',
        body: [
          'Das FEN-Feld nimmt Fairy FEN nach Joost de Heer an: Ein vorangestelltes `-` steht für eine neutrale Figur, `*1`, `*2`, `*3` drehen eine Figur um 90°, 180° oder 270° im Uhrzeigersinn. Gewöhnliche FEN-Buchstaben behalten ihre Bedeutung; `N` ist also immer ein Springer.',
          {
            head: ['Figur', 'Fairy FEN'],
            rows: [
              ['Weißer Läufer', '`B`'],
              ['Schwarzer Läufer', '`b`'],
              ['Neutraler Läufer', '`-B` oder `-b`'],
              ['Weißer Läufer, um 90° gedreht', '`*1B`'],
              ['Schwarze Dame, um 270° gedreht', '`*3q`'],
              ['Neutraler Turm, um 180° gedreht', '`-*2R` oder `-*2r`'],
              ['Grashüpfer (umgedrehte Dame)', '`*2Q`'],
              ['Nachtreiter (umgedrehter Springer)', '`*2N`']
            ]
          },
          'Für ein Diagramm genügt eine FEN mit der Aufstellung. Benannte Figuren, Attribute und Bedingungen gehören nicht zur Fairy FEN; sie stehen im Popeye-Problem. Das Brett hat 8 × 8 Felder.'
        ]
      },
      'problem-tab': {
        title: 'Tab „Problem“',
        body: [
          {
            steps: [
              '**Forderung**: Gib sie ein, wähle eine Vorgabe wie `#2`, `h#2`, `s#2`, `r#2`, `ser-h#5` oder `h=2` oder wechsle zu **Strukturiert**, um einen SStipulation-Ausdruck von Popeye einzugeben.',
              '**Bedingungen**: eine oder mehrere je Zeile mit Parametern, zum Beispiel `Circe RexInclusive Mirror` oder `Imitator d4`. Abkürzungen folgen den Regeln von Popeye. Das Suchfeld umfasst alle 242 Popeye-Bedingungen samt Parameterschreibweise. Jede Bedingung lässt sich einzeln ändern oder entfernen.',
              '**Optionen**: Löseoptionen wie `SetPlay`, `Try` oder `WhiteToPlay`; alle 38 sind durchsuchbar.',
              '**Veröffentlichung** (freiwillig): Autor, Titel, Quelle, Bemerkung und Zwillinge.',
              'Drücke **Auf das Brett anwenden**. Die Legende unter dem Brett zeigt dann Forderung, Bedingungen und die verwendeten benannten Figuren.'
            ]
          }
        ]
      },
      'stipulations-and-parameters': {
        title: 'Forderungen, Parameter und Zwillinge',
        body: [
          {
            bullets: [
              '`#2` verlangt Matt in zwei Zügen, `h#2` ist ein Hilfsmatt in zwei, `s#2` ein Selbstmatt in zwei. Wechsle zu **Strukturiert**, um `SStipulation` einzugeben. Die Zielauswahl enthält Beispiele für 23 Popeye-Zielarten wie Schlagfall, Rundlauf, Beweispartie und A nach B.',
              'In den Listen genügt ein Wortanfang ohne Rücksicht auf Groß- und Kleinschreibung nur, wenn er einen Namen eindeutig bestimmt; ein genauer Name hat Vorrang. `madr` steht für Madrasi, `Circ` ist mehrdeutig. Zum Einfügen mehrerer Einträge oder langer Parameter dient die Codetaste neben dem Suchfeld. Popeye prüft Schreibweise und Verträglichkeit beim Lösen.',
              'Autor, Titel, Quelle und Bemerkung stehen unter **Veröffentlichung**. Gib je Zeile einen Zwilling ein oder beginne mit einer Vorlage. Zur Wahl stehen 13 Zwillingsarten und `ZeroPosition`. Beim Anwenden wird die Legende aktualisiert; klappe sie auf, um Märchenfiguren oder Zwillinge zu sehen.'
            ]
          }
        ]
      },
      'popeye-files': {
        title: 'Popeye-Dateien',
        body: [
          '**Importieren** und **Speichern** stehen in der Kopfzeile des Studios. Der Import liest Popeye-Dateien (`.inp`, `.txt`), Olive-Dateien (`.olv`) und `.fen`-Dateien; beim Speichern wählst du das Format, Popeye `.inp` oder Olive `.olv`, und das angewendete Problem wird heruntergeladen. Eine Popeye-Eingabedatei sieht so aus:',
          { pre: POPEYE_INPUT },
          {
            bullets: [
              'Figuren, Forsyth-Aufstellung, Forderung, Bedingungen, Optionen, Autoren, Bemerkungen und Zwillinge bleiben erhalten. In der Popeye-Notation ist `S` der Springer und `N` der Nachtreiter.',
              'Ein 8 × 8-Problem auf Englisch, Deutsch oder Französisch öffnet sich auf dem Brett. Deutsche und französische Probleme behalten ihre Sprache: Bearbeiten und **Speichern** schreiben sie in dieser Sprache zurück, während Popeye die mit seinen eigenen Tabellen erstellte englische Übersetzung löst.',
              'Eine Datei mit mehreren Problemen öffnet sich als Sammlung: Eine Leiste über den Tabs führt jedes Problem mit Autor und Forderung auf und hat Tasten für zurück und weiter. Vollständig unsichtbare Steine haben kein Feld; ihre Anzahl steht als Bemerkung im Problem, wird unter **Problem** bearbeitet und an Popeye übergeben. Ein nicht lesbares Problem bleibt als **Kann nicht angezeigt werden** in der Liste.',
              'Zwillinge löst Popeye; die erste Lösung jedes Zwillings zeigt seine Bezeichnung, etwa `b) wQd1-->c1`.'
            ]
          }
        ]
      },
      'composition-round-trip': {
        title: 'Von der Komposition zur Datei und zurück',
        body: [
          {
            steps: [
              'Importiere eine Stellung oder setze die benannten Figuren und Attribute, die deine Regeln brauchen. Änderungen an der Palette gelten für später gesetzte Figuren; Figuren auf dem Brett behalten ihre Identität.',
              'Fülle den Tab „Problem“ aus und drücke **Auf das Brett anwenden**. Öffne die Analyse, um das Problem zu lösen und seine Varianten anzusehen.',
              'Mit **Speichern** erhältst du eine übertragbare Datei: `.inp` für Popeye, `.olv` für Olive. Wird ein importiertes Olive-Problem mit gleicher Stellung, Forderung, gleichen Optionen und Zwillingen wieder als `.olv` gespeichert, bleiben Lösung und Schlagwörter erhalten, auch nach dem Neuladen der Seite. Markierungen, Pfeile und gedrehte Symbole werden in beiden Formaten gespeichert. Der Import reicht bis 1 MB. In einer Sammlung wechselst du über die Auswahl oder die Pfeile; gespeichert wird das Problem auf dem Brett.',
              'Nimm ein Bild für das Aussehen und eine `.inp`-Datei für die ursprünglichen Regeln. Prüfe vor dem Veröffentlichen Steinzahl, Bedingungen, Quellen und Legende unabhängig vom Ergebnis des Lösers.'
            ]
          }
        ]
      },
      'export-sharing-and-latex': {
        title: 'Export, Teilen und LaTeX',
        body: [
          {
            bullets: [
              'PNG-, JPEG- und SVG-Exporte enthalten Legende, Bedingungen und Quellen. SVG bettet auch die Ausgangsnotation ein. Die gedruckten Problemangaben lassen sich in den Exporteinstellungen abschalten.',
              'Links speichern die Stellung im Teil der Adresse nach `#`, den Browser nie an einen Server senden.',
              'Im [LaTeX-Studio](/latex) nutzen Märchenschachstellungen das Paket `diagram`, das neutrale und gedrehte Figuren unterstützt. LaTeX hat eigene Zeichen und lässt nicht darstellbare Symbole womöglich weg oder nähert sie an; kommt es auf das genaue Bild an, nimm ein Bild.',
              'Für Märchenschachstellungen ist die Datenbanksuche aus, weil Lichess und ChessDB nur orthodoxe FEN verstehen.'
            ]
          }
        ]
      },
      limits: {
        title: 'Grenzen',
        body: [
          'Im Editor kannst du Figuren frei setzen. Bedingungen wirken erst, wenn Popeye das Problem löst. Nimm eine benannte Figur, wenn es auf ihre genauen Züge ankommt. Das 8 × 8-Brett unterstützt Vierteldrehungen; beliebige Winkel, freie Beschriftungen und andere Brettgrößen bietet dieser Editor nicht.'
        ]
      }
    }
  },
  export: {
    title: 'Bildexport',
    intro:
      'Drücke die Downloadtaste über dem Brett, um die [Exportseite](/export) zu öffnen. Sie hat zwei Tabs: „Brettstil“ und „Exporteinstellungen“.',
    topics: {
      'board-style': {
        title: 'Brettstil',
        body: [
          {
            bullets: [
              '**Vorlagen** bietet 20 Farbschemata, darunter ein schwarz-weißes für den Druck. **Eigene** öffnet eine Farbauswahl mit Sofortvorschau. Wähle das helle oder dunkle Feld und ändere Farbton, Sättigung und Helligkeit. Zum Speichern dient die Kachel zum Hinzufügen auf der letzten Seite; gib einen Namen ein (bis zu 10 Zeichen). Eigene Vorgaben lassen sich ändern und löschen.',
              '**Schraffierte dunkle Felder** zeichnet dunkle Felder mit Schräglinien, wie in gedruckten Problembüchern üblich.',
              '**Figurensatz** wechselt zwischen 20 Figurensätzen. Die Wahl gilt für Brett, Vorschau und jeden Export.'
            ]
          }
        ]
      },
      'appearance-and-print': {
        title: 'Koordinaten, Rahmen und Größe auf dem Papier',
        body: [
          {
            bullets: [
              '**Koordinaten anzeigen** steuert die Beschriftung von Reihen und Linien. **Brettrahmen** schaltet die dünne Umrandung. Koordinatenrand und gedruckte Problemangaben vergrößern das Bild; die Zentimeterangabe gilt für das Spielbrett.',
              '**Pfeile und Markierungen** erscheint, wenn du im Editor etwas markiert hast. Entferne das Häkchen, um das Diagramm ohne Markierungen zu exportieren.',
              'Die Vorschau übernimmt die Ausrichtung aus dem Editor. Drehe das Brett dort, bevor du den Export öffnest. Die Feldnamen bleiben gleich.',
              'Soll bei einem Popeye-Problem nur das Brett erscheinen, schalte **Problemdetails unter dem Diagramm drucken** aus. Sonst stehen Angaben und Legende unter dem Diagramm. SVG behält die Ausgangsnotation in den Metadaten.',
              'PNG und JPEG enthalten Angaben zur Druckauflösung. SVG ist Vektorgrafik: Lege die Breite im Satzprogramm fest, wenn es sie in anderer Größe importiert.'
            ]
          }
        ]
      },
      'export-settings': {
        title: 'Exporteinstellungen',
        body: [
          {
            steps: [
              'Kreuze ein oder mehrere **Formate** an: PNG (verlustfrei, am besten für den Druck), JPEG (kleinere Dateien) oder SVG (Vektor, für jede Größe).',
              'Wähle die **Qualität**: 1× sind 300 DPI, 2× 600, 3× 900 und 4× 1200 DPI. Höhere Qualität erhöht die Pixelzahl bei gleicher Brettbreite. SVG bleibt Vektorgrafik.',
              'Wähle die gedruckte **Brettgröße**: 4, 6 oder 8 cm, oder gib einen Wert zwischen 4 und 8 cm ein.',
              'Benenne auf Wunsch die Dateien. Trenne Namen mit Kommas, um jedes Format zu benennen, zum Beispiel `image1, vector1`. Leere Namen werden zu `chessboard`.',
              'Schalte auf Wunsch **Ordnername** ein, um die Dateien zusammenzuhalten. Chrome und Edge fragen nach dem Ort des Ordners; andere Browser laden ihn als ZIP herunter. Bei mehreren Formaten oder einem Ordner packt **ZIP herunterladen** alles in ein Archiv.',
              'Drücke **Herunterladen**. Lässt sich ein Format nicht erzeugen, werden die übrigen trotzdem geladen, und eine Meldung nennt den Grund. Der Stapelexport hat eigene Anzeigen und eine Pausentaste.'
            ]
          }
        ]
      },
      'formats-and-sizes': {
        title: 'Formate und Größen',
        body: [
          {
            head: ['Qualität', 'DPI', 'Brett 4 cm', 'Brett 6 cm', 'Brett 8 cm'],
            rows: [
              ['1×', '300', '472 px', '709 px', '945 px'],
              ['2×', '600', '945 px', '1,417 px', '1,890 px'],
              ['3×', '900', '1,417 px', '2,126 px', '2,835 px'],
              ['4×', '1,200', '1,890 px', '2,835 px', '3,780 px']
            ]
          },
          'Die Größen gelten nur für das Brett; Koordinaten fügen einen schmalen Rand hinzu. PNG und JPEG tragen ihre DPI, sodass Textverarbeitung und Druckprogramme sie in der gewählten Größe platzieren. SVG enthält die Figurenzeichnungen und öffnet sich überall ohne Zusatzdateien. Popeye-Kompositionen können Quellen und Legende unter dem Brett drucken.'
        ]
      },
      'file-delivery': {
        title: 'Einzelne Dateien, Ordner und ZIP-Archive',
        body: [
          'Der Hinweis am Dateinamen nennt die Reihenfolge der Formate. Gib bei mehreren Formaten je einen Namen in dieser Reihenfolge an oder lass das Feld leer. Entferne beanstandete Zeichen und prüfe die Dateiliste vor dem Download.',
          '**Herunterladen** speichert einzelne Dateien, solange **Ordnername** aus ist. Ist es an, wähle den übergeordneten Ordner, sofern der Browser das kann. **ZIP herunterladen** packt alles in ein Archiv. Blockiert ein Browser wiederholte Downloads, ist ZIP der einfachste Weg.'
        ]
      },
      'copy-instead-of-download': {
        title: 'Kopieren statt herunterladen',
        body: [
          'Die Taste **Kopieren** über dem Brett legt ein PNG des Diagramms in die Zwischenablage, bereit für Dokument, Chat oder Folie.'
        ]
      }
    }
  },
  batch: {
    title: 'Stapelexport',
    intro:
      'Die Seite [Erweitert](/advanced-fen) exportiert bis zu 10 Stellungen auf einmal, mit gemeinsamen oder eigenen Einstellungen. Lade nur das aktuelle Diagramm oder alle als ZIP für Arbeitsblatt, Artikel oder Kurs.',
    topics: {
      'add-positions': {
        title: 'Stellungen hinzufügen',
        body: [
          {
            bullets: [
              'Öffne die Seite mit **Erweitert** über dem FEN-Feld oder drücke **Hinzufügen** in der FEN-Leiste, um die aktuelle Stellung in den Stapel zu legen.',
              'Füge unter **Stellungen** je Karte eine FEN, Fairy FEN oder ein Popeye-Problem ein. Sind alle Karten gefüllt, erscheint eine neue, bis zu 10. Ein grüner Punkt zeigt eine gültige Stellung; das Symbol der Zwischenablage fügt ein, der Stern speichert als Favorit.',
              'Jede Karte nennt ihr Format; eine Popeye-Karte fasst Forderung, Bedingungen, Figuren und Zwillinge zusammen. Ein Popeye-Problem nimmt die volle Breite ein und behält seine Zeilenumbrüche.',
              '**Importieren** liest eine `.inp`-, `.txt`- oder `.fen`-Datei. **Alles leeren** verlangt einen zweiten Klick, bevor der Stapel geleert wird.'
            ]
          }
        ]
      },
      'import-and-validation': {
        title: 'Sammelimport, Dubletten und ungültige Stellungen',
        body: [
          {
            bullets: [
              'Importiere eine Datei bis 1 MB: je Zeile eine FEN oder Fairy FEN oder vollständige Popeye-Blöcke. Der Stapel übernimmt neue gültige Stellungen bis zur Grenze von 10 und meldet übersprungene.',
              'Ungültige Karten können zum Korrigieren in der Liste bleiben; Vorschau und Export nutzen nur gültige Stellungen. Das gilt auch für die Übergabe an LaTeX.',
              'Entfernst du eine Karte, verschwindet sie nur aus diesem Stapel. Einen Favoriten verwaltest du unabhängig davon im Verlauf.'
            ]
          }
        ]
      },
      'preview-and-export': {
        title: 'Vorschau und Export',
        body: [
          {
            steps: [
              'Öffne **Vorschau / Export** → **Brettstil und Vorschau**. Der Player zeigt jede Stellung automatisch oder per Pfeil, damit du den Stapel vor dem Download prüfen kannst.',
              'Wähle Farben, schraffierte dunkle Felder und Figurensatz für die angezeigte Stellung. Jede kann ihren eigenen Stil haben; **Auf alle Stellungen anwenden** überträgt Farben, Figuren, Koordinaten, Rahmen, Ausrichtung und Exporteinstellungen auf alle.',
              'Wähle unter **Exporteinstellungen** Formate, Qualität und Brettgröße wie beim Einzelexport und lade das ZIP herunter. Lässt sich eine Datei nicht erzeugen, enthält das ZIP trotzdem alle anderen, und eine Meldung nennt die fehlende.'
            ]
          }
        ]
      },
      'playback-and-styling': {
        title: 'Wiedergabe, eigene Einstellungen und gemeinsamer Stil',
        body: [
          'Blättere mit „Zurück“ oder „Weiter“ oder lass die Stellungen automatisch abspielen. Das Intervall änderst du in der Wiedergabeleiste. Das Vorschaubrett ist bearbeitbar; das ändert die gewählte Stellung im Stapel.',
          'Ist **Auf alle Stellungen anwenden** aus, gelten Änderungen nur für die angezeigte Stellung. Schalte es ein, um die Einstellungen auf den ganzen Stapel anzuwenden, und prüfe danach einzeln gestaltete Diagramme. Der Stellungszähler zeigt das aktuelle Diagramm.'
        ]
      },
      'smart-file-naming': {
        title: 'Dateinamen, Einzel- und ZIP-Download',
        body: [
          {
            bullets: [
              'Gib `Tactic` ein, um `Tactic-1`, `Tactic-2` und so weiter in Stapelreihenfolge zu erhalten.',
              'Gib `Sicilian[1-4], Trap[5-6]` ein, um die erste Gruppe von `Sicilian-1` bis `Sicilian-4` und die zweite ab `Trap-1` zu nummerieren. Das Formular zeigt den Namen des aktuellen Diagramms vorab.',
              '**Aktuelle herunterladen** exportiert nur die Stellung in der Vorschau in den gewählten Formaten. **ZIP herunterladen** packt alle gültigen Stellungen. Bei mehreren Formaten entstehen je Stellung mehrere Dateien.'
            ]
          }
        ]
      },
      'send-the-batch-to-latex': {
        title: 'Den Stapel an LaTeX senden',
        body: [
          'Unter der Vorschau übergibt **Alle im LaTeX-Studio öffnen** alle gültigen Stellungen an das LaTeX-Studio. Ein Projekt, das nur die unveränderte Grundstellung enthält, wird ersetzt; sonst werden die Stellungen angehängt und Dubletten übersprungen.'
        ]
      }
    }
  },
  latex: {
    title: 'LaTeX-Studio',
    intro:
      'Das [LaTeX-Studio](/latex) macht aus bis zu 100 Stellungen LaTeX für Bücher, Zeitschriften und Problemsammlungen. Der Quelltext entsteht in deinem Browser; du kompilierst ihn mit pdfLaTeX oder in Overleaf.',
    topics: {
      workflow: {
        title: 'Ablauf',
        body: [
          {
            steps: [
              'Füge unter **Diagramme** Stellungen und ihre Angaben hinzu.',
              'Wähle unter **Dokument** Layout, Beschriftungsstil, Größe und Art der Ausgabe.',
              'Prüfe unter **Exportieren** die Vorschau und lade die `.tex`-Datei herunter oder kopiere den Code.',
              'Kompiliere mit den Befehlen, die der Tab „Export“ zeigt.'
            ]
          }
        ]
      },
      'diagrams-tab': {
        title: 'Tab „Diagramme“',
        body: [
          {
            bullets: [
              'Die Liste links zeigt alle Diagramme in Druckreihenfolge und lässt sich nach Autor, Forderung oder FEN durchsuchen.',
              '**Hinzufügen** öffnet einen Dialog für Stellungen aus Text oder Datei. Dort fügt **Aus dem Verlauf** gespeicherte Stellungen hinzu.',
              'Rechts bearbeitest du FEN, Beschriftungsstil dieses Diagramms, Forderung, Auszeichnung, Autor (`Surname, First name`, mehrere durch `;` getrennt) und Quelle. **Für alle Diagramme verwenden** überträgt sie auf alle Diagramme.',
              '**Lösung** enthält Beschriftung, Bemerkung und die Lösung, die im Lösungsteil gedruckt wird.',
              'Im Layout „Kommentiertes Brett“ nimmt **Marken** Felder wie `e4 d5`, eingekreiste Felder und Pfeile wie `e2-e4 g1-f3` an.',
              'Mit den Pfeilen über dem Editor gehst du zum vorigen oder nächsten Diagramm, verschiebst, verdoppelst oder löschst es.'
            ]
          }
        ]
      },
      'bulk-import-and-history': {
        title: 'Diagramme aus Text, Datei, Verlauf oder Stapel hinzufügen',
        body: [
          {
            bullets: [
              'Öffne **Hinzufügen**, um eine Stellung oder Liste einzufügen, eine Datei zu öffnen oder die Grundstellung hinzuzufügen. Der Dialog zeigt, wie viele Stellungen erkannt wurden und wie viele passen.',
              'Gib bei FEN und Fairy FEN je Zeile eine Stellung ein, auf Wunsch mit Angaben hinter senkrechten Strichen, zum Beispiel `4k3/8/8/8/8/8/8/4K3 w - - 0 1 | Loyd, Sam | Example | #2`.',
              'Füge vollständige Popeye-Blöcke samt Zeilenumbrüchen ein; Autor, Quelle und Forderung landen, falls vorhanden, in den Beschriftungsfeldern. Über **Aus dem Verlauf** fügst du gespeicherte Stellungen ohne Abtippen hinzu.',
              '**Alle im LaTeX-Studio öffnen** im Stapelexport sendet gültige Diagramme ins Projekt. Ein unverändertes Startprojekt wird ersetzt; sonst werden neue Stellungen bis zur Grenze von 100 Diagrammen angehängt.'
            ]
          }
        ]
      },
      'captions-and-metadata': {
        title: 'Problemangaben, Partiebeschriftungen und Lösungen',
        body: [
          'Zu einem Problem gehören Forderung, Auszeichnung, Autor und Quelle. Die erweiterten Felder umfassen Widmung, „nach“, Version, Bedingungen und Zwillinge. Partiebeschriftungen haben Felder für Weiß, Schwarz, Turnier und Datum. Text für Beschriftung, Bemerkung und Lösung steht unter **Lösung**; schalte **Lösungsteil** ein, um Lösungen am Ende zu drucken.',
          'Jedes Diagramm übernimmt den Beschriftungsstil des Dokuments oder hat einen eigenen. Nutze **Für alle Diagramme verwenden** erst, wenn die Angaben des Ausgangsdiagramms stimmen. Ordne Diagramme mit „nach vorn“ und „nach hinten“; die Liste entspricht der Druckreihenfolge.'
        ]
      },
      'diagram-marks': {
        title: 'Ausrichtung, Markierungen, Kreise und Pfeile je Diagramm',
        body: [
          'Wo möglich, drehst du ein Diagramm, ohne die FEN zu ändern. Das Layout „Problemdiagramm“ druckt Weiß immer unten, ohne Koordinaten, und die Steinzahl neben der Forderung. Im Layout **Kommentiertes Brett** gibst du Felder wie `e4 d5` für Markierungen, `f7` für einen Kreis oder Paare wie `e2-e4 g1-f3` für Pfeile an. Jede Art hat ihre eigene Farbe. Korrigiere beanstandete Felder und Pfeile vor dem Export.',
          'Bretter im Dokument verwenden den schwarz-weißen Druckstil. Die Vorschau zeigt die Zeichen des Pakets auf einem Blatt; kompiliere den Quelltext und prüfe das fertige PDF vor der Veröffentlichung.'
        ]
      },
      layouts: {
        title: 'Layouts',
        body: [
          {
            head: ['Layout', 'Paket', 'Geeignet für'],
            rows: [
              [
                'Klassisches Brett',
                '`skak`',
                'Einfache Diagramme mit Koordinaten.'
              ],
              [
                'Kommentiertes Brett',
                '`chessboard`',
                'Pfeile, Markierungen, Kreise, Koordinaten und Zugrecht.'
              ],
              [
                'Problemdiagramm',
                '`diagram`',
                'Schraffierte Bretter wie im Problembuch mit Autor, Quelle, Auszeichnung, Forderung und Steinzahl. Einziges Layout für Märchenschachstellungen.'
              ]
            ]
          }
        ]
      },
      'caption-styles': {
        title: 'Beschriftungsstile',
        body: [
          {
            head: ['Stil', 'Text um das Brett'],
            rows: [
              [
                'Problem',
                'Nummer und Angaben oben; (Weiß+Schwarz) unten links, Forderung unten rechts.'
              ],
              [
                'Studie',
                'Nummer und Angaben oben; Forderung und Figurenzahl zentriert unten.'
              ],
              [
                'Partie',
                'Weiß, Schwarz, Turnier und Datum oben; Beschriftung und Zugrecht unten.'
              ],
              ['Schlicht', 'Nur die Nummer oben und die Forderung unten.'],
              ['Klassisch', 'Alles untereinander unter dem Brett.']
            ]
          },
          'Der Tab „Dokument“ legt den Standardstil fest; jedes Diagramm kann davon abweichen.'
        ]
      },
      'document-tab': {
        title: 'Tab „Dokument“',
        body: [
          {
            bullets: [
              '**Brettgröße**: Winzig, Klein, Normal oder Groß. **Diagramme pro Zeile**: 1 bis 4, je nach Layout. Eine Prüfung warnt, wenn ein Brett breiter als seine Spalte ist, und schlägt eine passende Spaltenzahl vor.',
              '**Diagramme nummerieren** druckt No. 1, No. 2 und so weiter; **Lösungsteil** führt alle Lösungen am Ende auf. „Klassisches Brett“ und „Kommentiertes Brett“ können Koordinaten und Steinzahl zeigen, letzteres auch die Markierung des Zugrechts.',
              'Für ein vollständiges Dokument: Titel, Autor, Papier (A4, A5, Letter), Schriftgröße (10, 11, 12 pt), Klasse (article, report, book) und Ränder von 5 bis 50 mm.'
            ]
          },
          {
            head: ['Ausgabe', 'Was du bekommst'],
            rows: [
              [
                'Dokument',
                'Eine vollständige .tex-Datei von \\documentclass bis \\end{document}. Lässt sich direkt kompilieren.'
              ],
              [
                'Schnipsel',
                'Nur die \\usepackage-Zeile und die Diagramme zum Einfügen in dein eigenes Dokument.'
              ],
              [
                'Abbildung',
                'Ein eigenständiges, auf die Diagramme zugeschnittenes Dokument für eine PDF-Abbildung.'
              ]
            ]
          }
        ]
      },
      'export-tab': {
        title: 'Tab „Export“',
        body: [
          {
            bullets: [
              'Die Zähler zeigen die Zahl der Diagramme, Zeilen und Kilobyte.',
              'Gib den **Dateinamen** ein und lade die `.tex`-Datei mit **Herunterladen** herunter oder kopiere den Code mit **Kopieren**.',
              '**Vorschau** zeichnet die Diagramme auf ein Blatt; **Code** zeigt den Quelltext mit Syntaxfarben.',
              '**Installieren** und **Kompilieren** zeigen die genauen Befehle `tlmgr install` und `pdflatex` für dein Layout und deine Ausgabe.'
            ]
          }
        ]
      },
      'compile-the-document': {
        title: 'Das Dokument kompilieren',
        body: [
          {
            bullets: [
              '**Ohne Installation**: Lege in Overleaf ein Projekt an, füge die Dokument-Ausgabe ein und kompiliere. Verwende das Paket, das dein Layout braucht.',
              '**TeX Live oder TinyTeX**: Führe den Installationsbefehl aus dem Tab „Export“ aus, dann `pdflatex chess-diagrams.tex`.',
              '**MiKTeX** (Windows) installiert fehlende Pakete beim ersten Gebrauch. **MacTeX** (macOS) enthält sie bereits.',
              'Prüfe die Paketpfade mit `kpsewhich skak.sty chessboard.sty diagram.sty`; für jede Datei muss ein Pfad erscheinen.'
            ]
          }
        ]
      },
      projects: {
        title: 'Projekte',
        body: [
          {
            bullets: [
              'Das Projekt wird automatisch im Browser gespeichert und ist beim nächsten Besuch noch da.',
              '**Projekte → Projekt speichern** lädt es als `.json`-Datei herunter, **Projekt öffnen** öffnet eine solche Datei. **Neues Projekt** beginnt ein leeres Projekt.',
              '**Rückgängig** nimmt das Löschen eines Diagramms, ein neues Projekt oder das Öffnen einer Datei zurück.'
            ]
          }
        ]
      },
      'project-library': {
        title: 'Gespeicherte Projekte, Bibliothek und Projekt-JSON',
        body: [
          '**Projekte → Gespeicherte Projekte** listet die auf diesem Gerät gespeicherten Projekte auf. Dort wechselst, löschst und stellst du sie wieder her. **Neues Projekt** beginnt ein eigenes Projekt. **Projekt speichern** exportiert bearbeitbares JSON; **Projekt öffnen** importiert es als eigenes Projekt. Eine `.tex`-Datei dient der Veröffentlichung und ersetzt keine Projektsicherung.',
          'Bewahre für jede Veröffentlichung, die du mitnehmen oder wiederherstellen willst, ein Projekt-JSON auf. Die Bibliothek gehört zum Browser; die Anmeldung bringt Projekte nicht auf ein anderes Gerät.'
        ]
      },
      'safe-output': {
        title: 'Sichere Ausgabe',
        body: [
          'Textfelder werden für LaTeX maskiert, du kannst also `#2`, `50%` oder `R&D` einfach eintippen. Ungültige Stellungen stehen als übersprungen in der Liste; korrigiere sie vor dem endgültigen Export. Angabenfelder fassen bis zu 500, Lösungen bis zu 2000 Zeichen.'
        ]
      }
    }
  },
  history: {
    title: 'Verlauf und Favoriten',
    intro:
      'ChessViewer merkt sich die Stellungen, mit denen du arbeitest. Im [Verlauf](/fen-history) kannst du sie finden, neu laden und ordnen.',
    topics: {
      lists: {
        title: 'Listen',
        body: [
          {
            bullets: [
              '**Aktiv** enthält deine letzten Stellungen, neueste zuerst, ohne feste Grenze. Sie liegen in der IndexedDB dieses Browsers.',
              '**Favoriten** sind Stellungen, die du mit „Speichern“ oder dem Stern markiert hast. Sie werden nie archiviert oder gekürzt.',
              '**Archiv** hält ältere Stellungen aus dem Weg. Reaktiviere eine, um sie zurückzuholen. Gelöscht wird nur, was du selbst löschst.'
            ]
          }
        ]
      },
      status: {
        title: 'Status',
        body: [
          {
            head: ['Kennzeichen', 'Bedeutung'],
            rows: [
              ['Frisch', 'In den letzten 7 Tagen verwendet'],
              ['Älter', 'Zuletzt vor 7 bis unter 30 Tagen verwendet'],
              ['Veraltet', 'Seit 30 Tagen oder länger nicht verwendet'],
              [
                'Archiviert',
                'Geeignete Stellungen wandern nach 90 Tagen ohne Nutzung automatisch ins Archiv'
              ]
            ]
          }
        ]
      },
      'autosave-and-duplicates': {
        title: 'Automatisches Speichern und Dubletten',
        body: [
          {
            bullets: [
              'Während du arbeitest, wird je Sitzung eine Karte **Entwurf** wenige Sekunden nach der letzten Änderung aktualisiert. Aus dreißig Änderungen werden nie dreißig Karten.',
              'Ist eine Stellung schon im Verlauf, aktualisiert das Speichern ihre Karte, statt eine Kopie anzulegen. Zwei Stellungen gelten als gleich, wenn Figuren, Zugrecht, Rochade und En passant übereinstimmen; Zugzähler zählen nicht. Bei Popeye-Problemen werden auch Forderung, Bedingungen und Optionen verglichen.',
              '**Speichern**, ein Stern, ein Titel oder eine Notiz machen aus dem Entwurf eine dauerhafte Karte, die das automatische Speichern nie überschreibt.'
            ]
          }
        ]
      },
      'drafts-versus-move-tree': {
        title: 'Entwürfe, dauerhafte Karten und Zugbaum',
        body: [
          'Ein Entwurf folgt den Änderungen einer Sitzung. Bewusstes Speichern oder ein geänderter Titel, eine Notiz oder ein Tag machen daraus eine dauerhafte Karte. Spätere Änderungen können einen neuen Entwurf anlegen, ohne sie zu ersetzen. Eine geöffnete Karte beginnt mit ihrer Stellung, ohne den ursprünglichen Analysebaum wiederherzustellen.',
          'Brauchst du beides, behalte beides: Speichere die Stellung im Verlauf und exportiere aus dem Analysepanel die Stockfish-Analyse als PGN oder das Popeye-Ergebnis als Text.'
        ]
      },
      'find-a-position': {
        title: 'Eine Stellung finden',
        body: [
          {
            bullets: [
              'Filtere nach **Status**, **Art**, **Tag**, **Herkunft** (Manuelle Eingabe, Export, Drag & Drop) und einem Zeitraum **Von** / **Bis**. Sortiere nach letzter Aktivität, Erstellungsdatum oder Titel.',
              '**Suchen** durchsucht FEN, Titel, Notizen und Tags sowie Autor, Titel, Forderung und Bedingungen von Popeye-Problemen.',
              '**Laden** öffnet die Stellung im Editor; orthodoxe in Standard, Märchenschachstellungen im Märchenschach.'
            ]
          }
        ]
      },
      'card-actions': {
        title: 'Stellungen laden, kopieren, mit Tags versehen und auswählen',
        body: [
          {
            bullets: [
              '**Laden** öffnet eine aktive Karte im passenden Editor. Das Kopiersymbol liefert ihre FEN oder Popeye-Notation. Mit dem Stift änderst du Titel, Notizen und Tags; erlaubt sind 120 Zeichen für den Titel, 4000 für Notizen und 16 Tags mit je bis zu 32 Zeichen.',
              '**Archivieren** nimmt eine Karte aus der aktiven Liste. Im Archiv holt **Reaktivieren** sie zurück, **Löschen** entfernt sie. Löschen ist etwas anderes, als den Stern eines Favoriten zu entfernen.',
              'Mit den Kontrollkästchen bearbeitest du mehrere Karten zugleich. Die Befehle hängen von der Liste ab. Exportiere ausgewählte Karten für eine kleine Übertragung oder den ganzen Verlauf als Sicherung.'
            ]
          }
        ]
      },
      'details-for-composers': {
        title: 'Details für Komponisten',
        body: [
          {
            bullets: [
              'Jede Karte zeigt Art und Steinzahl und bei Popeye-Problemen Autor, Titel, Forderung und Bedingungen.',
              'Ergänze mit dem Stift eigene **Titel**, **Notizen** und **Tags**, etwa Turniernamen, Ideen oder Hinweise zur Version.',
              'Ausgewählte Karten kannst du in einem Schritt als Favorit markieren, archivieren, reaktivieren oder exportieren. **Exportieren** speichert eine JSON-Datei, **Importieren** führt sie zurück, ohne vorhandene Stellungen zu überschreiben.'
            ]
          }
        ]
      },
      'sync-between-devices': {
        title: 'Zwischen Geräten synchronisieren',
        body: [
          {
            bullets: [
              'Wenn du angemeldet bist, wird jede Karte einzeln synchronisiert. Änderungen an verschiedenen Feldern auf verschiedenen Geräten, etwa Titel hier und Tags dort, werden zusammengeführt.',
              'Ändert sich dasselbe Feld vor der Synchronisierung auf zwei Geräten, einigen sich alle auf eine Fassung; die andere bleibt an der Karte. Über das Kennzeichen **Konflikt** kannst du sie übernehmen, eine andere Stellung als eigene Karte behalten oder sie verwerfen.',
              'Archivieren und Löschen werden mitsynchronisiert, damit eine veraltete Offline-Kopie keine entfernte Karte zurückbringt. Nutze das Archiv, wenn du eine Stellung später reaktivieren willst.'
            ]
          }
        ]
      }
    }
  },
  settings: {
    title: 'Einstellungen und Konto',
    intro:
      'Die [Einstellungen](/settings) enthalten deine Vorlieben, deine Daten und nach der Anmeldung Konto und Sicherheit.',
    topics: {
      'settings-pages': {
        title: 'Seiten der Einstellungen',
        body: [
          {
            head: ['Seite', 'Was sie steuert'],
            rows: [
              [
                'Konto',
                'Anzeigename, Kontodetails und Cloud-Synchronisierung.'
              ],
              [
                'Darstellung und Barrierefreiheit',
                'Helles, dunkles oder Systemdesign; normaler oder hoher Kontrast; Farbsehmodus (Deuteranopie, Protanopie, Tritanopie), weniger Bewegung und Ziehempfindlichkeit.'
              ],
              [
                'Brettstil',
                'Feldfarben und Figurensatz für Brett und Exporte.'
              ],
              [
                'Sicherheit',
                'Zwei-Faktor-Anmeldung, Passwortänderung, Abmelden auf allen Geräten und letzte Sicherheitsereignisse. Nur für angemeldete Konten.'
              ],
              [
                'Datenverwaltung',
                'Belegter Speicher je Kategorie mit eigener Löschtaste, JSON-Sicherung exportieren und importieren, FEN-Verlauf löschen oder alle Daten zurücksetzen.'
              ]
            ]
          }
        ]
      },
      'device-preferences': {
        title: 'Design, Kontrast, Bewegung und Ziehempfindlichkeit',
        body: [
          '**System** folgt dem Design deines Betriebssystems. **Hoher Kontrast** macht Bedienelemente besser unterscheidbar. Farbsehmodi zeigen die Oberfläche bei Deuteranopie, Protanopie oder Tritanopie; exportierte Diagramme bleiben unverändert. Der Brettstil ist unabhängig vom hellen oder dunklen Design.',
          'Wähle Systembewegung, weniger oder volle Bewegung. Die Ziehempfindlichkeit reicht von „Niedrig“ (ignoriert versehentliche Berührungen) bis „Hoch“ (nimmt schneller auf); fällt die Geste schwer, setze per Klick oder Tippen.'
        ]
      },
      'accounts-and-sync': {
        title: 'Konto und Synchronisierung',
        body: [
          {
            bullets: [
              'Ein Konto ist freiwillig. Lege es unter [Registrieren](/auth/sign-up) an, um Verlauf und Einstellungen zu synchronisieren; bei der ersten Anmeldung kann geeigneter lokaler Bestand hochgeladen werden. Heruntergeladene Dateien und der ganze Arbeitsbereich des Browsers werden nicht übertragen.',
              'Die Daten liegen bei Supabase mit Sicherheit auf Zeilenebene: Nur dein Konto kann deine Zeilen lesen oder schreiben.',
              'Schalte unter „Sicherheit“ die **Zwei-Faktor-Anmeldung** ein. Beim Anmelden wird dann ein Code aus deiner Authentifizierungs-App verlangt.',
              'Um Konto und alle Cloud-Daten zu löschen, nutze **Konto löschen** unter „Konto“ oder schreib an {email}.'
            ]
          }
        ]
      },
      'account-management': {
        title: 'Kontoprofil, E-Mail und Passwort zurücksetzen',
        body: [
          {
            bullets: [
              'Lege unter [Registrieren](/auth/sign-up) ein Konto an und bestätige die E-Mail-Adresse. Kannst du dich nicht anmelden, öffne [Passwort vergessen](/auth/forgot-password) und setze über den Link in der E-Mail ein neues Passwort.',
              'Den Anzeigenamen änderst du unter „Konto“ mit dem Stift. Für eine neue E-Mail-Adresse wähle **E-Mail-Adresse ändern** und folge dem Link an die neue Adresse. Bis zur Bestätigung gilt die bisherige.',
              '**Kontodetails** zeigt Anmeldeart, Mitglied seit, letzte Anmeldung, Benutzer-ID und Prüf-ID für den Support. Gib die Prüf-ID an, wenn der Support danach fragt.'
            ]
          }
        ]
      },
      'two-factor-recovery': {
        title: 'Zwei-Faktor-Anmeldung, Wiederherstellungscodes und Sitzungen',
        body: [
          {
            bullets: [
              'Schalte die Zwei-Faktor-Anmeldung unter **Sicherheit** ein. Füge das Konto einer Authentifizierungs-App hinzu und gib den Prüfcode ein.',
              'Bewahre die Wiederherstellungscodes sicher auf. Ist die App nicht verfügbar, wähle beim Anmelden den Wiederherstellungscode. Ein benutzter Code gilt nicht noch einmal.',
              'Unter **Letzte Aktivitäten** siehst du die letzten Sicherheitsereignisse wie Passwortänderungen oder fehlgeschlagene Anmeldungen. Kommt dir etwas unbekannt vor, nutze **Überall abmelden** und ändere dein Passwort.'
            ]
          }
        ]
      },
      backups: {
        title: 'Sicherungen',
        body: [
          {
            bullets: [
              '**Daten exportieren** lädt eine JSON-Sicherung deiner Bretter, deines Verlaufs und deiner Einstellungen aus diesem Browser herunter.',
              '**Daten importieren** stellt eine Sicherung wieder her: Einstellungen aus der Datei ersetzen die aktuellen, der Verlauf wird mit dem vorhandenen zusammengeführt.',
              'Das Löschen der Browserdaten dieser Seite kann mehr entfernen, als das Konto synchronisiert. Exportiere vorher eine Sicherung und speichere deine LaTeX-Projekte einzeln.'
            ]
          }
        ]
      },
      'backup-scope': {
        title: 'Was Sicherung und Cloud-Synchronisierung umfassen',
        body: [
          {
            head: ['Inhalt', 'So behältst oder überträgst du es'],
            rows: [
              [
                'Verlauf und Favoriten',
                'Kontosynchronisierung, Verlauf als JSON oder Einstellungen → Daten exportieren.'
              ],
              [
                'Unterstützte Einstellungen',
                'Kontosynchronisierung oder JSON-Sicherung der Einstellungen.'
              ],
              [
                'LaTeX-Projekte',
                'Speichere für jedes Projekt das Projekt-JSON. Die Projektbibliothek wird nicht mit dem Konto synchronisiert.'
              ],
              [
                'Engine-Bewertungen',
                'Lokaler Zwischenspeicher. Sichere wichtige Ergebnisse mit der Downloadtaste der Analyse.'
              ],
              [
                'PNG-, JPEG-, SVG- und ZIP-Dateien',
                'Bewahre die Dateien in eigenen Ordnern oder Sicherungen auf.'
              ]
            ]
          },
          'Importiert werden JSON-Sicherungen bis 64 MB. Lade die Seite nach dem Wiederherstellen oder Löschen neu, damit die App ihre Einstellungen neu liest. Beim Löschen von **Brett und Anzeige** verschwinden auch gespeicherte Engine-Ergebnisse. Sichere deine Daten, bevor du sie löschst.'
        ]
      }
    }
  },
  notation: {
    title: 'Notation der Stellung',
    intro:
      'FEN beschreibt eine orthodoxe Stellung, Fairy FEN ergänzt Symbole, und die Popeye-Eingabe bewahrt eine ganze Komposition samt Regeln und Quellen.',
    topics: {
      'fen-fields': {
        title: 'Die sechs FEN-Felder',
        body: [
          { pre: START_POSITION },
          {
            head: ['Feld', 'Was einzutragen ist'],
            rows: [
              [
                '1. Aufstellung',
                'Acht Reihen, durch / getrennt, von Reihe 8 bis Reihe 1. Lies jede Reihe von a bis h. Die Ziffern 1–8 stehen für aufeinanderfolgende leere Felder.'
              ],
              ['2. Zugrecht', '`w / b`'],
              [
                '3. Rochade',
                'K und Q sind die kurze und lange Rochade von Weiß, k und q die von Schwarz. Ohne Rechte steht -.'
              ],
              [
                '4. En passant',
                'Das Zielfeld auf Reihe 3 oder 6 oder - für keines. Gemeint ist das übersprungene Feld, nicht das Standfeld des Bauern.'
              ],
              [
                '5. Halbzugzähler',
                'Halbzüge seit dem letzten Schlag- oder Bauernzug; beginnt bei 0.'
              ],
              [
                '6. Zugnummer',
                'Beginnt bei 1 und steigt nach jedem Zug von Schwarz.'
              ]
            ]
          },
          'Nimm `K Q R B N P` für Weiß und `k q r b n p` für Schwarz. Für Diagramme genügt die Aufstellung, `w - - 0 1` wird ergänzt. Gibst du weitere Angaben an, dann alle sechs Felder. Der Editor nimmt Stellungen zur Veranschaulichung auch an, wenn die Engine sie nicht als Partiestellung analysieren kann.'
        ]
      },
      'worked-examples': {
        title: 'Beispiele',
        body: [
          'In diesem En-passant-Beispiel steht der weiße Bauer auf e5, der schwarze nach einem Doppelschritt auf d5, und Weiß kann auf d6 schlagen. Füge die Zeile in den Editor ein, um die Felder anzusehen.',
          { pre: EN_PASSANT_POSITION },
          'In diesem Fairy-FEN-Beispiel steht `-*2Q` für ein Feld: eine um 180° gedrehte neutrale Dame auf e5. Eine Gangart ist damit nicht festgelegt.',
          { pre: FAIRY_POSITION }
        ]
      },
      'choose-notation': {
        title: 'FEN, Fairy FEN, Popeye und PGN',
        body: [
          {
            head: ['Format', 'Was es bewahrt', 'Wo es verwendet wird'],
            rows: [
              [
                'FEN',
                'Eine orthodoxe Stellung und ihre Zugangaben.',
                'Standard, Verlauf, Bildexport, Stapel, LaTeX.'
              ],
              [
                'Fairy FEN',
                'Eine Stellung mit neutralen, gedrehten oder Markersymbolen.',
                'Märchenschach-Studio, Verlauf, Bildexport, Stapel, LaTeX mit Märchenlayout.'
              ],
              [
                'Popeye .inp, Olive .olv',
                'Problemregeln, benannte Figuren, Attribute, Zwillinge und Quellen zusammen mit der Stellung.',
                'Märchenschach-Studio/Popeye und unterstützte Diagrammimporte.'
              ],
              [
                'PGN',
                'Eine Zugfolge, wahlweise mit Varianten und Annotationen.',
                'Lade es aus der Stockfish-Analyse herunter. Das FEN-Feld erwartet eine Stellung, kein PGN.'
              ]
            ]
          },
          'Fairy FEN in ChessViewer ist eine Diagrammnotation. Die Varianten-FEN von Fairy-Stockfish folgt anderen Regeln; beliebige Buchstaben bezeichnen hier keine benannte Figur.'
        ]
      },
      'input-limits': {
        title: 'Prüfung und Eingabegrenzen',
        body: [
          {
            bullets: [
              'Jede Reihe muss acht Felder ergeben. Prüfe die sieben Schrägstriche und die Groß- und Kleinschreibung.',
              'Das Zugrecht ist `w` oder `b`. Rochadebuchstaben dürfen sich nicht wiederholen; En passant ist `-` oder eine Linie von a bis h mit 3 oder 6.',
              'Der Halbzugzähler ist eine ganze Zahl ab 0. Die Zugnummer ist mindestens 1.',
              'Die Grenzen sind 93 Zeichen für FEN, 285 für Fairy FEN und 32.768 für ein einzelnes Popeye-Problem. Für **Importieren** gelten eigene Dateigrößen.'
            ]
          },
          'In der Popeye-Angabe `Pieces` steht `S` für den Springer und `N` für den Nachtreiter. In gewöhnlicher FEN und Fairy FEN ist der Springer `N`. Ein importierbares Beispiel steht unter [Popeye-Dateien](/docs/fairy-chess).'
        ]
      }
    }
  },
  shortcuts: {
    title: 'Tastatur und Touch',
    intro:
      'Jeder Editor funktioniert ohne Maus. Unter macOS nimm [[Cmd]], wo [[Ctrl]] steht. Während du in ein Textfeld schreibst, wirken die Kürzel nicht.',
    topics: {
      editor: {
        title: 'Editor',
        body: [
          {
            head: ['Tasten', 'Aktion'],
            rows: [
              ['[[Ctrl]] + [[Z]]', 'Rückgängig'],
              [
                '[[Ctrl]] + [[Y]] oder [[Ctrl]] + [[Shift]] + [[Z]]',
                'Wiederholen'
              ],
              [
                '[[←]] und [[→]] bei offener Analyse',
                'Vorheriger und nächster Zug'
              ],
              [
                '[[↑]] und [[↓]] bei offener Analyse',
                'Anfang und Ende der Variante'
              ],
              ['[[F]]', 'Brett drehen'],
              ['[[Delete]] oder [[Backspace]]', 'Gewählte Figur entfernen'],
              ['[[Esc]]', 'Auswahl aufheben oder Dialog schließen']
            ]
          }
        ]
      },
      board: {
        title: 'Brett',
        body: [
          {
            head: ['Tasten', 'Aktion'],
            rows: [
              ['[[Tab]]', 'Fokus auf das Brett setzen'],
              ['Pfeiltasten', 'Cursor zwischen den Feldern bewegen'],
              [
                '[[Enter]] oder [[Space]]',
                'Figur unter dem Cursor aufnehmen, dann setzen'
              ],
              [
                '[[Delete]] oder [[Backspace]]',
                'Figur unter dem Cursor entfernen'
              ],
              ['[[Esc]]', 'Aufgenommene Figur zurückstellen']
            ]
          },
          'Ein Screenreader sagt die ganze Stellung und jede Änderung an. Eine Figur aus der Palette nimmst du mit [[Enter]] auf und setzt sie mit denselben Tasten aufs Brett.'
        ]
      },
      palette: {
        title: 'Tasten der Palette',
        body: [
          {
            head: ['Tasten', 'Aktion'],
            rows: [
              [
                '1–6',
                'König, Dame, Turm, Läufer, Springer, Bauer wählen. Die aktuelle Farbe bleibt.'
              ],
              [
                '7–0 im Märchenschach',
                'Kreis, Kreuz, Quadrat, Dreieck wählen (7, 8, 9, 0). Stern und Damestein stehen in der Palette.'
              ],
              [
                'C / Shift+C',
                'Farbe vorwärts / rückwärts wechseln. Im Märchenschach auch Neutral.'
              ],
              [
                'R / Shift+R im Märchenschach',
                'Gewähltes Symbol im / gegen den Uhrzeigersinn drehen.'
              ],
              [
                'Shift+F10 auf einem Zug',
                'Menü des Zuges für Varianten und Annotationen öffnen.'
              ]
            ]
          },
          'Ein Palettenkürzel setzt den Fokus auf das Brett. Setze die Figur mit den Pfeiltasten und Enter oder Space.'
        ]
      },
      'touch-and-pointer': {
        title: 'Touch, Maus und Tastatur',
        body: [
          {
            bullets: [
              'Tippe oder klicke eine Figur der Palette und dann ein Feld an. Um etwas auf dem Brett zu bewegen, wähle es und dann das Ziel. Wähle das Ausgangsfeld erneut, um abzubrechen. Eine Palettenfigur lässt sich mehrfach setzen.',
              'Markierungen und Pfeile funktionieren per Klick, Tippen oder Tastatur. Ziehen ist weder für Figuren noch für Pfeile nötig.',
              'Mit Tab gehst du durch die Bedienelemente, mit Shift+Tab zurück. Das Brett ist ein einzelner Tabstopp; Pfeiltasten bewegen dich darin in der angezeigten Ausrichtung. Verlässt der Fokus Brett und andere pfeilgesteuerte Felder, scrollt die Seite wieder normal.',
              'Escape schließt einen Dialog oder beendet ein Brettwerkzeug. Der Fokus kehrt zu dem Element zurück, das den Dialog geöffnet hat. Kontrast, Bewegung und Empfindlichkeit findest du unter [Darstellung und Barrierefreiheit](/settings?tab=appearance).'
            ]
          }
        ]
      }
    }
  },
  troubleshooting: {
    title: 'Fehlerbehebung',
    intro:
      'Finde die Lösung anhand dessen, was du siehst. Folge den Schritten mit den genannten Bedienelementen.',
    topics: {
      'board-does-not-update': {
        title: 'Das Brett aktualisiert sich nicht oder eine Figur zieht nicht',
        body: [
          {
            bullets: [
              'Bei ungültiger Notation kann das Brett noch die letzte gültige Stellung zeigen. Sieh dir die Meldung unter dem Feld und die [Übersicht der sechs Felder](/docs/notation) an.',
              'Prüfe, wer am Zug ist und ob **Schachregeln erzwingen** an ist. Schalte es neben dem Brett aus oder bei geöffneter Computeranalyse in den Engine-Einstellungen. Drücke [[Escape]], um den Lösch-, Markierungs- oder Pfeilmodus zu verlassen.',
              'Scrollt beim Ziehen die Seite, tippe erst die Figur und dann das Ziel an oder nutze die [Tastatursteuerung](/docs/shortcuts). Die [Ziehempfindlichkeit](/settings?tab=appearance) bestimmt, wie leicht das Ziehen beginnt.'
            ]
          }
        ]
      },
      'engine-does-not-start': {
        title: 'Die Engine startet nicht oder meldet unvollständige Ergebnisse',
        body: [
          {
            bullets: [
              'Prüfe den Schalter im Panel und warte beim ersten Mal, bis die Engine geladen ist. Versuche es bei einem Ladefehler mit stabiler Verbindung erneut.',
              'Stockfish braucht eine orthodoxe, analysierbare Stellung. Prüfe Könige, Bauern, Zugrecht und Zugangaben. Öffne eine Märchenkomposition im Märchenschach-Studio und wende das Problem an, bevor du Popeye startest.',
              'Prüfe bei unvollständiger Popeye-Suche das Zeitlimit. Ein Fehler ist etwas anderes als eine abgeschlossene Suche ohne Lösung. Beginne mit einer einfachen Forderung und füge Bedingungen und Optionen einzeln hinzu, um die Ursache zu finden.',
              'Ist das Gerät überfordert, beginne mit kürzerer Zeit, weniger Varianten oder weniger Speicher. Siehe [Engine-Einstellungen und Ausgabe](/docs/engines).'
            ]
          }
        ]
      },
      'popeye-import-problems': {
        title: 'Eine Popeye-Datei lässt sich nicht laden oder lösen',
        body: [
          {
            bullets: [
              'Prüfe, ob die Datei vollständige Problemblöcke enthält und höchstens 1 MB groß ist. Wähle bei mehreren Problemen ein anderes, wenn das aktuelle Figuren nutzt, die der Editor nicht zeigen kann.',
              'Ein darstellbares Diagramm kann trotzdem nicht unterstützte Befehle oder ungültige Parameter enthalten. Schreibe statt mehrdeutiger Kürzel den vollen Namen der Bedingung oder Option. Prüfe bei Popeye-Figuren `S` für Springer und `N` für Nachtreiter.',
              'Das Formular **Problem** ändert das Brett erst, wenn du **Auf das Brett anwenden** drückst. Wähle für echte Zugregeln eine benannte Figur, statt ein Symbol zu drehen.'
            ]
          }
        ]
      },
      'clipboard-and-downloads': {
        title: 'Zwischenablage, Downloads oder Ordner sind blockiert',
        body: [
          {
            bullets: [
              'Füge Text mit [[Ctrl]]/[[Cmd]] + [[V]] ein, wenn die Taste die Zwischenablage nicht lesen kann. Lässt sich ein Bild nicht kopieren, lade ein PNG herunter; zum Teilen markiere und kopiere den Link im Dialog.',
              'Blockiert der Browser mehrere automatische Downloads, wähle **ZIP herunterladen**. Ist kein Ordnerzugriff möglich, entpacke das ZIP am gewünschten Ort.',
              'Stimmt die gedruckte Größe nicht, schalte im Druckdialog die Anpassung an die Seite aus und prüfe die Breite im Satzprogramm. Bei SVG legst du die Breite dort fest.'
            ]
          }
        ]
      },
      'latex-compile-errors': {
        title: 'LaTeX überspringt ein Brett oder kompiliert nicht',
        body: [
          {
            bullets: [
              'Suche in der Liste der übersprungenen Diagramme nach ungültiger Notation. Wähle für Märchenschachstellungen **Problemdiagramm**; kommt es auf die genaue Zeichnung an, exportiere ein Bild.',
              'Kompiliere ein **Dokument** direkt. Füge **Schnipsel** oder **Abbildung** in ein vorhandenes Dokument ein und ergänze die nötigen Pakete in dessen Präambel.',
              'Fehlt ein Paket, nutze den Installationsbefehl im Tab „Export“. Passen Bretter nicht in die Spalten, verkleinere sie, verringere die Spaltenzahl oder vergrößere die Druckbreite.'
            ]
          }
        ]
      },
      'missing-work': {
        title: 'Stellungen, Projekte oder Einstellungen fehlen',
        body: [
          {
            bullets: [
              'Prüfe Browserprofil und Adresse der Website, bei synchronisiertem Verlauf auch das Konto. Setze im Verlauf die Filter zurück und sieh unter **Favoriten** und **Archiv** nach, bevor du eine Stellung verloren gibst.',
              'Öffne **Projekte → Gespeicherte Projekte** im LaTeX-Studio, um zu einem gespeicherten Projekt zurückzukehren, oder stelle es aus einer JSON-Datei wieder her. Exportiere Projekte einzeln, bevor du Browserdaten löschst.',
              'Bei einem Synchronisierungskonflikt öffne das Kennzeichen **Konflikt** der Karte. Behalte beide Stellungen, wenn beide nützlich sind. Siehe [Sicherung und Wiederherstellung](/docs/settings).'
            ]
          }
        ]
      }
    }
  }
};
