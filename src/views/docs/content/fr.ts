import type { Handbook } from '@/views/docs/handbook';

import {
  EN_PASSANT_POSITION,
  FAIRY_POSITION,
  POPEYE_INPUT,
  START_POSITION
} from './examples';

export const handbook: Handbook = {
  page: {
    title: 'Manuel de ChessViewer',
    content: 'Documentation',
    chapters: 'Chapitres de la documentation',
    sequence: 'Ordre des pages',
    previous: 'Chapitre précédent',
    next: 'Chapitre suivant',
    readGuide: 'Lire le guide de l’éditeur',
    openEditor: 'Ouvrir l’éditeur',
    groups: {
      start: 'Pour commencer',
      compose: 'Composer et publier',
      manage: 'Gérer votre travail',
      reference: 'Référence'
    },
    search: {
      region: 'Rechercher dans le manuel',
      field: 'Rechercher dans la documentation',
      hint: 'Rechercher dans le manuel…',
      clear: 'Effacer la recherche',
      none: 'Aucun résultat. Essayez un nom de fonction comme « roque », « jumeaux » ou « DPI ».',
      matches: 'Sujets correspondants : {count}'
    }
  },
  overview: {
    title: 'Présentation',
    intro:
      'ChessViewer transforme des positions d’échecs en diagrammes de qualité éditoriale. Il couvre les échecs orthodoxes, les compositions féeriques et la sortie LaTeX pour les livres et bulletins. Vous pouvez modifier, analyser et exporter un diagramme sans installer de logiciel ni créer de compte.',
    topics: {
      'first-diagram': {
        title: 'Votre premier diagramme',
        body: [
          {
            steps: [
              'Ouvrez [Standard](/). Collez une position dans **Notation FEN**, ou choisissez une pièce et posez-la sur une case. Si vous n’avez qu’une image du diagramme, recréez la position avec la palette.',
              'Dans **Détails de la position**, indiquez le trait et les droits particuliers. Retournez l’échiquier au besoin et utilisez les outils pour marquer des cases ou tracer des flèches.',
              'Choisissez **Partager** pour un lien vers la position, **Copier** pour un PNG rapide, ou **Télécharger / Exporter** pour la taille d’impression, le style et les formats.',
              '**Enregistrer** ajoute la position aux favoris de l’historique, **Ajouter** l’ajoute au lot. Pour une publication avec crédits et solutions, commencez un projet LaTeX.'
            ]
          }
        ]
      },
      workspaces: {
        title: 'Espaces de travail',
        body: [
          {
            head: ['Page', 'Ce que vous créez', 'Ce que vous obtenez'],
            rows: [
              [
                '[Standard](/)',
                'Positions orthodoxes à partir d’une FEN ou à la main',
                'PNG, JPEG, SVG, lien de partage'
              ],
              [
                '[Studio d’échecs féeriques](/fairy-chess)',
                'Symboles neutres et tournés, 162 pièces nommées, toutes les conditions et options de Popeye, résolution par Popeye',
                'PNG, JPEG, SVG avec légende, Popeye .inp, Olive .olv'
              ],
              [
                '[LaTeX](/latex)',
                'Jusqu’à 100 diagrammes avec crédits, énoncés et solutions',
                '.tex pour skak, chessboard ou diagram'
              ],
              [
                '[Exporter le diagramme d’échecs](/export)',
                'Un diagramme prêt à imprimer, dans le style de votre choix',
                'PNG, JPEG, SVG'
              ],
              [
                '[Export FEN par lot](/advanced-fen)',
                'Jusqu’à 10 positions avec un style commun ou individuel',
                'ZIP d’images, transfert vers LaTeX'
              ]
            ]
          }
        ]
      },
      'choose-a-workflow': {
        title: 'Choisir la bonne sortie',
        body: [
          {
            bullets: [
              '**Étudier un coup :** ouvrez l’[Analyse par ordinateur](/docs/engines) et enregistrez l’arbre de coups de Stockfish en PGN.',
              '**Envoyer une composition à un solveur :** choisissez Popeye `.inp` ou Olive `.olv` dans **Enregistrer** pour conserver les règles et les crédits.',
              '**Imprimer un diagramme ou une fiche :** utilisez l’export d’images pour des fichiers, ou le studio LaTeX pour un document modifiable avec légendes.',
              '**Passer à un autre navigateur :** exportez une sauvegarde JSON de l’historique ou des paramètres et enregistrez chaque projet LaTeX séparément.'
            ]
          }
        ]
      },
      'how-your-work-is-stored': {
        title: 'Où votre travail est conservé',
        body: [
          'Le travail de l’éditeur, les préférences et les projets actifs sont enregistrés dans ce navigateur. L’historique, les analyses en cache et la bibliothèque de projets LaTeX utilisent aussi son stockage. Un changement de profil, une fenêtre privée, un quota atteint ou l’effacement des données peut rendre ce travail inaccessible. Gardez des sauvegardes indépendantes de ce qui compte.',
          'Un **compte facultatif** synchronise l’historique et les préférences prises en charge. L’analyse et la création d’images se font sur cet appareil. La recherche en base n’envoie une position orthodoxe au service choisi que si vous le demandez. Un lien partagé donne à son destinataire l’accès à la position qu’il contient. Voir [Compte et synchronisation](/docs/settings) pour ce qui est transféré.'
        ]
      },
      'supported-browsers': {
        title: 'Navigateurs pris en charge',
        body: [
          'ChessViewer est conçu pour les navigateurs récents, sur ordinateur et mobile. Certaines fonctions en dépendent : le choix d’un dossier, l’accès au presse-papiers et Stockfish multithread peuvent varier. Voir [Clavier et tactile](/docs/shortcuts) pour les alternatives au glisser-déposer.'
        ]
      },
      'limits-to-know': {
        title: 'Limites à connaître',
        body: [
          'Vous pouvez placer librement les pièces dans les éditeurs. Stockfish et Popeye cherchent dans les limites de temps et de mémoire fixées ; une recherche arrêtée ou limitée est signalée comme incomplète. Un symbole tourné sans pièce nommée n’a pas de règle de marche : Popeye ne peut pas résoudre avec lui.'
        ]
      }
    }
  },
  editor: {
    title: 'Éditeur standard',
    intro:
      'La page [Standard](/) transforme toute position d’échecs en diagramme. Placez la position, choisissez l’apparence de l’échiquier, puis copiez, partagez ou exportez.',
    topics: {
      'set-up-a-position': {
        title: 'Placer une position',
        body: [
          {
            steps: [
              '**Collez une FEN** dans le champ FEN. L’échiquier se met à jour dès qu’elle est valide ; sinon, une erreur explique le problème.',
              '**Faites glisser des pièces** depuis les palettes blanche et noire, ou cliquez sur une pièce puis sur une case. Pour retirer des pièces, utilisez **Effacer** dans les outils de l’échiquier.',
              '**Utilisez le clavier** : placez le focus sur l’échiquier, déplacez-vous avec les flèches, prenez et posez une pièce avec [[Enter]] ou [[Space]], retirez-la avec [[Delete]].'
            ]
          }
        ]
      },
      'fen-toolbar': {
        title: 'Barre FEN',
        body: [
          {
            bullets: [
              '**Coller** lit une FEN dans le presse-papiers.',
              '**Ajouter** met la position dans le lot de la page [Avancé](/advanced-fen) et devient vert. Appuyez de nouveau pour la retirer.',
              '**Enregistrer** enregistre la position dans vos favoris.',
              '**Réinitialiser** charge la position initiale et **Effacer** vide l’échiquier.'
            ]
          }
        ]
      },
      'board-actions': {
        title: 'Actions sur l’échiquier',
        body: [
          {
            bullets: [
              '**Annuler** et **Rétablir** parcourent vos modifications : [[Ctrl]] + [[Z]] et [[Ctrl]] + [[Y]].',
              '**Retourner** place les Noirs en bas : [[F]].',
              '**Détails de la position** définit le trait, les droits de roque et la case de prise en passant. Annuler rétablit les réglages précédents.',
              '**Copier** place un PNG de l’échiquier dans le presse-papiers.',
              '**Partager** affiche le lien et la notation. Le destinataire ouvre la position dans l’éditeur correspondant ; son style, les dessins, l’historique et l’état du moteur ne sont pas transmis.',
              '**Télécharger** ouvre la page d’export avec tous les formats et toutes les tailles.',
              'Les coordonnées et le cadre sont toujours visibles dans l’éditeur. Pour modifier le diagramme exporté, utilisez **Afficher les coordonnées** et **Cadre de l’échiquier** sur la page d’export.'
            ]
          }
        ]
      },
      'board-annotations': {
        title: 'Surlignages, flèches et compteur de pièces',
        body: [
          {
            bullets: [
              '**Effacer** retire la pièce de la case choisie. **Surligner** surligne une case ou retire le surlignage. En mode **Flèche**, glissez du départ à l’arrivée ou choisissez les deux cases dans l’ordre. Choisissez-les de nouveau pour supprimer la flèche. Vous pouvez aussi tracer une flèche avec le bouton droit sans changer d’outil.',
              '**Effacer les marques** retire tous les surlignages et flèches. Le texte de la position, le lien et **Copier l’image** ne les contiennent pas. La page d’export, si : gardez **Flèches et surbrillances** coché pour les imprimer en PNG, JPEG et SVG. Pour LaTeX, utilisez la mise en page « Échiquier annoté » du studio LaTeX.',
              'Le compteur des outils indique Blancs + Noirs, puis Neutres s’il y en a. Il aide à vérifier un diagramme d’après le nombre de pièces imprimé d’un problème.'
            ]
          }
        ]
      },
      'position-actions': {
        title: 'Miroir, rotation, décalage et inversion des couleurs',
        body: [
          {
            head: ['Outil', 'Effet sur la position'],
            rows: [
              [
                'Miroir',
                'Reflète gauche–droite, haut–bas ou selon une diagonale (a8–h1 ou a1–h8).'
              ],
              [
                'Pivoter',
                'Tourne la position de 90° à gauche, de 180° ou de 90° à droite.'
              ],
              [
                'Décaler',
                'Décale la position d’une case dans l’une des huit directions, vue des Blancs. Une direction est désactivée si une pièce ou un marqueur devait sortir de l’échiquier.'
              ],
              [
                'Couleurs → Échanger sur place',
                'Échange Blancs et Noirs sur leurs cases ; les pièces neutres gardent leur couleur.'
              ],
              [
                'Couleurs → Inverser les couleurs',
                'Reflète les rangées et échange les couleurs : une pièce blanche en a1 devient noire en a8. Le trait change.'
              ],
              [
                'Retourner',
                'Change le camp affiché en bas. La position et le nom des cases restent les mêmes.'
              ]
            ]
          },
          'Ces transformations peuvent être annulées. Elles effacent les droits de roque et de prise en passant ; vérifiez **Détails de la position** avant d’analyser. Si la composition a des paramètres de condition ou des jumeaux qui citent des cases, relisez le texte ensuite.'
        ]
      },
      'free-editing-and-legal-moves': {
        title: 'Édition libre et coups légaux',
        body: [
          'Par défaut, l’échiquier sert à composer des diagrammes, y compris des positions intermédiaires impossibles en partie. Les coups orthodoxes légaux joués à tour de rôle sont enregistrés comme coups. En mode libre, une modification hors tour ou illégale change le diagramme sans consommer de coup.',
          '**Appliquer les règles** limite la page Standard aux coups légaux et montre les cases accessibles à la pièce choisie. La même option se trouve à côté de l’échiquier et, quand l’analyse est ouverte, dans **Paramètres du moteur**. Désactivez-la pour modifier librement. Voir [suites Popeye](/docs/engines) pour son effet avec Popeye.'
        ]
      },
      'keyboard-editing': {
        title: 'Édition au clavier',
        body: [
          {
            bullets: [
              '[[1]]–[[6]] : Roi, Dame, Tour, Fou, Cavalier, Pion. La couleur choisie est conservée.',
              'Féerique : [[7]] cercle, [[8]] croix, [[9]] carré, [[0]] triangle.',
              '[[C]] alterne Blancs et Noirs (et Neutres en féerique). [[Shift]] + [[C]] alterne en sens inverse.',
              'Symboles féeriques : [[R]] tourne dans le sens horaire, [[Shift]] + [[R]] en sens inverse. Une pièce nommée garde son identité quand sa couleur change.',
              'La sélection place le focus sur l’échiquier. Les flèches et [[Enter]] posent, [[Delete]] retire, [[Escape]] annule. Les raccourcis n’agissent pas dans les champs de texte ni les menus ouverts.'
            ]
          }
        ]
      },
      'open-a-position-from-a-link': {
        title: 'Ouvrir une position depuis un lien',
        body: [
          'Ajoutez une FEN encodée pour URL après `#position=` et l’éditeur l’ouvre directement, par exemple `chessvision.org/#position=…`. Le partage et l’historique utilisent cette forme. Les navigateurs n’envoient pas cette partie dans la requête HTTP. Toute personne qui reçoit l’adresse complète peut lire la position.'
        ]
      },
      'embed-a-board': {
        title: 'Intégrer un échiquier à un site',
        body: [
          'Dans [Standard](/) ou le [Studio d’échecs féeriques](/fairy-chess), ouvrez **Partager** et choisissez 320, 480 ou 640 px sous **Intégrer à un site**. **Copier le code** fournit un `<iframe>` à coller dans le HTML d’un blog ou d’une page de cours.',
          'L’échiquier garde la position, l’orientation, les couleurs des cases et le jeu de pièces du moment de la copie. Pour le modifier plus tard, copiez un nouveau code. Les lecteurs ne peuvent pas déplacer les pièces ; un clic ouvre la position dans l’éditeur.',
          'L’adresse peut aussi s’écrire à la main : `chessvision.org/embed?fen=…`, ou `?popeye=…` pour un problème Popeye. Les éléments facultatifs sont `orientation` (`white` ou `black`), `light` et `dark` (six chiffres hexadécimaux sans `#`) et `pieces` (un jeu de pièces comme `cburnett`). Une valeur incorrecte affiche une explication à la place de l’échiquier. L’énoncé et les conditions d’un problème ne figurent pas sur l’échiquier ; ils s’ouvrent avec lui dans l’éditeur.',
          'La page intégrée ne lit ni le compte, ni l’historique, ni les réglages du lecteur.'
        ]
      },
      'database-search': {
        title: 'Recherche en base',
        body: [
          'Sous l’échiquier, **Rechercher** cherche la position sur Lichess ou ChessDB. Un résultat peut s’ouvrir dans un nouvel onglet. **Ouvrir**, pour PDB et YACPDB, ouvre le site pour une recherche manuelle ; connectez-vous-y si nécessaire. La recherche automatique n’envoie la FEN que sur demande et peut exiger une vérification Cloudflare Turnstile. Une position féerique ne peut pas être envoyée d’ici.'
        ]
      }
    }
  },
  engines: {
    title: 'Analyse par ordinateur',
    intro:
      'Ouvrez l’analyse avec l’icône d’ordinateur à côté de l’échiquier. Les moteurs fonctionnent dans votre navigateur ; aucune position n’est envoyée à un serveur d’analyse. L’interrupteur du panneau suspend ou reprend la recherche. Les résultats sont conservés sur votre appareil, même après un rechargement ou la fermeture de l’onglet.',
    topics: {
      'standard-chess-stockfish': {
        title: 'Échecs orthodoxes · Stockfish',
        body: [
          {
            bullets: [
              'Choisissez Stockfish 18 ou 19 Lite dans **Paramètres du moteur**. L’évaluation est donnée du point de vue des Blancs. La profondeur et les variantes candidates s’affichent au fil de la recherche.',
              'Réglez le temps, la mémoire, les threads et le nombre de variantes. Les threads exigent une page isolée (cross-origin isolated) ; sinon, la version à un seul thread est utilisée.',
              'Survolez un coup pour prévisualiser sa position. Sélectionnez-le pour le jouer. L’icône de cible demande à Stockfish d’examiner la menace adverse. Les variantes candidates peuvent être déroulées.'
            ]
          }
        ]
      },
      'fairy-chess-popeye': {
        title: 'Échecs féeriques · Popeye',
        body: [
          {
            bullets: [
              'Le [Studio d’échecs féeriques](/fairy-chess) résout l’énoncé, les conditions et les options de l’onglet **Problème** avec Popeye 4.103. Le résultat est un nombre de solutions, pas une évaluation Stockfish.',
              'Réglez le temps, la mémoire, le nombre de solutions visibles (1–5), les menaces et les variantes défensives. Parcourez les autres avec les flèches sous la liste. Déroulez une solution pour voir ses coups ; survolez pour un aperçu sur un petit échiquier, ou sélectionnez un coup pour l’afficher sur le grand.',
              'Les pièces nommées et les conditions suivent la notation et les règles de Popeye. Tourner un symbole sans nom ne définit pas sa marche. Une recherche limitée dans le temps peut ne trouver qu’une partie des solutions.'
            ]
          }
        ]
      },
      'settings-reference': {
        title: 'Paramètres des moteurs et valeurs par défaut',
        body: [
          {
            head: ['Réglage', 'Stockfish', 'Popeye'],
            rows: [
              [
                'Temps de recherche',
                'De 5 secondes à 10 minutes ; 10 secondes par défaut.',
                'Mêmes choix ; 30 secondes par défaut.'
              ],
              [
                'Mémoire',
                'Table de 16, 32, 64, 128 ou 256 Mo ; valeur par défaut selon l’appareil.',
                '16, 32, 64 ou 128 Mo ; 32 Mo par défaut.'
              ],
              [
                'Résultats',
                '1 à 3 variantes candidates ; 3 par défaut.',
                'Toutes les solutions de chaque jumeau, sans limite de nombre. Menaces et variantes défensives sont activées par défaut.'
              ],
              [
                'Threads',
                'Huit au plus, ou le nombre de cœurs de l’appareil, sur une page isolée ; sinon un seul thread.',
                'Pas de réglage des threads.'
              ],
              [
                'Modèle',
                '18 Lite par défaut ; 19 Lite est aussi disponible.',
                'Popeye 4.103.'
              ]
            ]
          },
          'Pendant la mise au point, préférez des recherches courtes ou moins de variantes. Augmentez le temps pour une recherche plus complète ; cela ne fait pas d’un résultat limité une preuve d’exhaustivité.'
        ]
      },
      'search-lifecycle': {
        title: 'Suspendre, rouvrir et réutiliser l’analyse',
        body: [
          {
            bullets: [
              'À la première utilisation, le moteur se télécharge avant de chercher. L’interrupteur ou la fermeture du panneau arrête le calcul et garde les derniers résultats. Rouvrez-le pour reprendre une analyse interrompue, le résultat précédent restant visible.',
              'Les résultats appartiennent à la position et aux réglages qui les ont produits. Modifier l’un d’eux peut lancer une nouvelle recherche. Revenir à une demande terminée peut réutiliser son résultat ; une autre position n’emprunte jamais l’évaluation précédente.',
              'Jusqu’à 80 positions par moteur sont conservées sur cet appareil. L’arbre de coups est enregistré séparément pour chaque éditeur, indépendamment de l’historique FEN. Il conserve jusqu’à 1000 positions, puis supprime d’abord les variantes les plus anciennes. Effacez les évaluations en cache dans [Paramètres → Gestion des données](/settings?tab=data).'
            ]
          }
        ]
      },
      'move-tree': {
        title: 'Arbre de coups, branches et annotations',
        body: [
          {
            bullets: [
              'Cliquer sur un coup du moteur n’ajoute la suite que jusqu’au demi-coup choisi. L’aperçu au survol ne change jamais l’échiquier. Panneau ouvert, parcourez l’arbre avec les boutons début, précédent, suivant et fin. « Suivant » suit la première branche, « Fin » la variante principale.',
              'Cliquez avec le bouton droit sur un coup ou utilisez [[Shift]] + [[F10]]. Commencez une autre variante depuis la position précédente, promouvez une branche, ajoutez ou effacez `!`, `?`, `!!`, `??`, `!?` ou `?!`.',
              'Supprimez le coup et ses suites, les coups qui le suivent ou ceux qui le précèdent. Cette dernière action fait de la position la nouvelle racine et garde ses suites. **Restaurer la dernière modification** annule la dernière modification de l’arbre tant que vous n’avez pas joué d’autre coup.',
              'Les placements libres, retraits et transformations sont des modifications de position, affichées à part des coups numérotés. Seules les suites jouées entrent dans l’arbre ; les variantes candidates peuvent changer sans le modifier.'
            ]
          }
        ]
      },
      'fairy-continuations': {
        title: 'Suites Popeye et limites du solveur',
        body: [
          'En jeu féerique réglementé, les coups proposés viennent des solutions enregistrées par Popeye, y compris prises, renaissances et autres effets en plusieurs étapes. Si plusieurs coups ont les mêmes cases de départ et d’arrivée, choisissez la suite voulue dans la fenêtre. Laissez les règles désactivées pour modifier librement le diagramme.',
          'Les jumeaux ont des étiquettes distinctes. La limite de temps ou une interruption peuvent laisser des solutions inconnues. Une recherche s’arrête aussi après 16 384 positions enregistrées ou 512 Ko de sortie et garde les solutions trouvées ; précisez l’énoncé pour voir le reste.'
        ]
      },
      'variations-and-download': {
        title: 'Variantes et téléchargement',
        body: [
          {
            bullets: [
              'Cliquez avec le bouton droit sur un coup et choisissez **Nouvelle ligne de variante**. L’échiquier revient à la position précédant ce coup et une ligne vide apparaît. Jouez un coup pour la remplir ou fermez-la.',
              'L’icône de téléchargement enregistre votre analyse. Stockfish produit un fichier PGN lisible par d’autres logiciels, avec variantes, annotations et lignes du moteur pour la position actuelle. Popeye produit un fichier texte avec la position, l’énoncé et la sortie enregistrée.'
            ]
          }
        ]
      },
      'engine-licenses-and-source': {
        title: 'Licences et code source des moteurs',
        body: [
          'Les moteurs ont leurs propres licences et leur code source. Lisez la [notice de Stockfish](/licenses/stockfish/NOTICE.txt), la [notice de Popeye](/licenses/popeye/NOTICE.txt) et les [licences tierces](/licenses/README.md). Popeye devant être distribué en entier, l’archive complète de ses sources est fournie avec sa notice.'
        ]
      }
    }
  },
  'fairy-chess': {
    title: 'Studio d’échecs féeriques',
    intro:
      'Le [Studio d’échecs féeriques](/fairy-chess) crée des diagrammes de composition avec des pièces neutres et tournées, 162 pièces nommées du catalogue Popeye, des énoncés, conditions et options, et les résout avec Popeye 4.103. L’onglet **Diagramme** partage l’échiquier, les outils et l’export de l’éditeur standard ; l’onglet **Problème** contient l’énoncé, les conditions, les options et les crédits.',
    topics: {
      'symbols-tab': {
        title: 'Onglet Symboles',
        body: [
          {
            bullets: [
              'La première page contient les rangées **blanches et noires**, la seconde les pièces **neutres** et les **marqueurs**. Utilisez les points, les flèches du clavier ou un balayage sur téléphone. Chaque rangée a six formes orthodoxes. Une pièce neutre appartient aux deux camps et se dessine moitié blanche, moitié noire.',
              'Le **sélecteur de rotation** (0°, 90°, 180°, 270°) tourne tous les symboles de la palette. Par convention, une Dame renversée est une Sauterelle et un Cavalier renversé un Noctambule ; les autres sens se précisent dans l’énoncé ou la légende.',
              '**Marqueurs** signale des cases par un cercle, une croix, un carré, un triangle, un astérisque ou un pion de dames. Choisissez blanc, noir ou neutre à côté des boutons de page.',
              'Faites glisser un symbole sur l’échiquier, ou cliquez dessus puis sur une case.'
            ]
          }
        ]
      },
      'named-pieces-tab': {
        title: 'Onglet Pièces nommées',
        body: [
          {
            bullets: [
              'Le catalogue contient les 162 pièces du manuel anglais de Popeye, dont les six orthodoxes, présentées en disques à lettres sur deux rangées par page. Changez de page avec les points, les flèches ou un balayage.',
              'Le sélecteur **Blanc / Noir / Neutre** fixe la couleur des pièces placées.',
              'Le filtre par famille limite le catalogue aux bondisseurs, coureurs, sauteurs et autres groupes. Ces groupes sont propres à ChessViewer, pour faciliter la navigation.',
              '**Rechercher** trouve une pièce par son nom ou son code Popeye, comme `G` pour Grasshopper ou `N` pour Nightrider.',
              '**Attributs** active l’un des 20 attributs de Popeye, comme Royal, Chameleon, Kamikaze ou Paralysing. Les pièces placées pendant ce temps le portent.',
              'Les pièces dotées d’un signe conventionnel sont dessinées avec lui ; les autres apparaissent par leur code et sont expliquées dans la légende imprimée. Deux pièces de même signe restent distinctes dans l’historique, l’annulation et l’export.'
            ]
          }
        ]
      },
      'fairy-fen': {
        title: 'Fairy FEN',
        body: [
          'Le champ FEN accepte la Fairy FEN définie par Joost de Heer : le préfixe `-` marque une pièce neutre, et `*1`, `*2`, `*3` tournent une pièce de 90°, 180° ou 270° dans le sens horaire. Les lettres FEN habituelles gardent leur sens : `N` est toujours un Cavalier.',
          {
            head: ['Pièce', 'Fairy FEN'],
            rows: [
              ['Fou blanc', '`B`'],
              ['Fou noir', '`b`'],
              ['Fou neutre', '`-B` ou `-b`'],
              ['Fou blanc, tourné de 90°', '`*1B`'],
              ['Dame noire, tournée de 270°', '`*3q`'],
              ['Tour neutre, tournée de 180°', '`-*2R` ou `-*2r`'],
              ['Sauterelle (Dame renversée)', '`*2Q`'],
              ['Noctambule (Cavalier renversé)', '`*2N`']
            ]
          },
          'Une FEN réduite au placement suffit pour un diagramme. Les pièces nommées, attributs et conditions ne font pas partie de la Fairy FEN ; ils sont conservés dans le problème Popeye. L’échiquier fait 8 × 8.'
        ]
      },
      'problem-tab': {
        title: 'Onglet Problème',
        body: [
          {
            steps: [
              '**Énoncé** : saisissez-le, choisissez un modèle comme `#2`, `h#2`, `s#2`, `r#2`, `ser-h#5` ou `h=2`, ou passez en mode **Structuré** pour entrer une expression SStipulation de Popeye.',
              '**Conditions** : une ou plusieurs par ligne avec leurs paramètres, par exemple `Circe RexInclusive Mirror` ou `Imitator d4`. Les abréviations suivent les règles de Popeye. La recherche couvre les 242 conditions de Popeye avec la syntaxe de leurs paramètres. Chaque condition peut être modifiée ou retirée.',
              '**Options** : options de résolution comme `SetPlay`, `Try` ou `WhiteToPlay`, avec recherche parmi les 38.',
              '**Publication** (facultatif) : auteur, titre, source, remarque et jumeaux.',
              'Appuyez sur **Appliquer à l’échiquier**. La légende sous l’échiquier montre alors l’énoncé, les conditions et les pièces nommées utilisées.'
            ]
          }
        ]
      },
      'stipulations-and-parameters': {
        title: 'Énoncés, paramètres et jumeaux',
        body: [
          {
            bullets: [
              '`#2` demande un mat en deux ; `h#2` est un mat aidé en deux ; `s#2` un mat inverse en deux. Passez en mode **Structuré** pour saisir `SStipulation`. Le sélecteur de but propose des exemples de 23 types de buts Popeye : prise, circuit, partie justificative, de A à B, etc.',
              'Dans les listes, un début de mot, sans distinction de casse, ne suffit que s’il désigne un seul nom ; un nom exact l’emporte. `madr` désigne Madrasi ; `Circ` est ambigu. Pour coller plusieurs entrées ou des paramètres détaillés, utilisez le bouton de code à côté de la recherche. Popeye vérifie la syntaxe et la compatibilité lors de la résolution.',
              'Ajoutez auteur, titre, source et remarque dans **Publication**. Saisissez un jumeau par ligne ou partez d’un modèle. Le sélecteur propose 13 types de jumeaux et `ZeroPosition`. L’application du problème met la légende à jour ; dépliez-la pour voir les pièces féeriques ou les jumeaux.'
            ]
          }
        ]
      },
      'popeye-files': {
        title: 'Fichiers Popeye',
        body: [
          '**Importer** et **Enregistrer** se trouvent dans l’en-tête du studio. L’import lit les fichiers Popeye `.inp` et `.txt`, Olive `.olv` et `.fen` ; l’enregistrement demande le format, Popeye `.inp` ou Olive `.olv`, et télécharge le problème appliqué. Un fichier d’entrée Popeye ressemble à ceci :',
          { pre: POPEYE_INPUT },
          {
            bullets: [
              'Les pièces, le placement Forsyth, l’énoncé, les conditions, options, auteurs, remarques et jumeaux sont conservés. En notation Popeye, `S` est le Cavalier et `N` le Noctambule.',
              'Un problème 8 × 8 en anglais, allemand ou français s’ouvre sur l’échiquier. Les problèmes allemands et français gardent leur langue : l’édition et **Enregistrer** les réécrivent dans cette langue, tandis que Popeye résout la traduction anglaise faite avec ses propres tables.',
              'Un fichier de plusieurs problèmes s’ouvre comme collection : une barre au-dessus des onglets liste chaque problème avec son auteur et son énoncé, avec des boutons précédent et suivant. Les pièces totalement invisibles n’ont pas de case : leur nombre est gardé en remarque, se modifie dans **Problème** et est transmis à Popeye. Un problème illisible reste dans la liste avec la mention **Affichage impossible**.',
              'Popeye résout les jumeaux ; la première solution de chacun montre son étiquette, comme `b) wQd1-->c1`.'
            ]
          }
        ]
      },
      'composition-round-trip': {
        title: 'De la composition au fichier, et retour',
        body: [
          {
            steps: [
              'Importez une position ou placez les pièces nommées et attributs que demandent vos règles. Les changements de palette concernent les pièces placées ensuite ; celles déjà posées gardent leur identité.',
              'Remplissez l’onglet Problème, puis **Appliquer à l’échiquier**. Ouvrez l’analyse pour résoudre le problème appliqué et examiner ses variantes.',
              '**Enregistrer** donne un fichier portable : `.inp` pour Popeye, `.olv` pour Olive. Si un problème Olive importé est réenregistré en `.olv` avec la même position, le même énoncé, les mêmes options et jumeaux, sa solution et ses mots-clés sont conservés, même après le rechargement de la page. Les cases marquées, les flèches et les symboles tournés sont enregistrés dans les deux formats. L’import accepte jusqu’à 1 Mo. Dans une collection, changez de problème avec le sélecteur ou les flèches ; l’enregistrement exporte celui de l’échiquier.',
              'Utilisez une image pour l’apparence et un fichier `.inp` pour les règles d’origine. Avant de publier, vérifiez le nombre de pièces, les conditions, les crédits et la légende indépendamment du résultat du solveur.'
            ]
          }
        ]
      },
      'export-sharing-and-latex': {
        title: 'Export, partage et LaTeX',
        body: [
          {
            bullets: [
              'Les exports PNG, JPEG et SVG comprennent la légende, les conditions et les crédits. Le SVG intègre aussi la notation source. Vous pouvez désactiver les détails imprimés dans les paramètres d’export.',
              'Les liens de partage placent la position dans la partie de l’adresse après `#`, que les navigateurs n’envoient jamais à un serveur.',
              'Dans le [Studio LaTeX](/latex), les positions féeriques utilisent le paquet `diagram`, qui gère les pièces neutres et tournées. LaTeX a ses propres signes et peut omettre ou approcher ceux qu’il ne sait pas représenter ; utilisez une image si le dessin exact compte.',
              'La recherche en base est désactivée pour les positions féeriques, car Lichess et ChessDB ne comprennent que la FEN orthodoxe.'
            ]
          }
        ]
      },
      limits: {
        title: 'Limites',
        body: [
          'Vous pouvez placer librement les pièces. Les conditions s’appliquent quand Popeye résout le problème. Utilisez une pièce nommée si ses coups exacts comptent. L’échiquier 8 × 8 accepte les symboles tournés par quarts ; les angles libres, étiquettes de texte et autres tailles d’échiquier ne sont pas proposés.'
        ]
      }
    }
  },
  export: {
    title: 'Export d’images',
    intro:
      'Appuyez sur le bouton de téléchargement au-dessus de l’échiquier pour ouvrir la [page d’export](/export). Elle a deux onglets : Style de l’échiquier et Paramètres d’export.',
    topics: {
      'board-style': {
        title: 'Style de l’échiquier',
        body: [
          {
            bullets: [
              '**Préréglages** propose 20 thèmes de couleurs, dont un thème noir et blanc pour l’impression. **Personnalisé** ouvre un sélecteur en direct. Choisissez la case claire ou foncée pour régler teinte, saturation et luminosité. Pour enregistrer la paire, utilisez la tuile d’ajout de la dernière page, donnez un nom (10 caractères au plus) et enregistrez. Vos thèmes peuvent être modifiés ou supprimés.',
              '**Cases foncées hachurées** dessine les cases foncées en lignes diagonales, l’aspect classique des recueils de problèmes.',
              '**Jeu de pièces** propose 20 jeux de pièces. Le choix s’applique à l’échiquier, aux aperçus et à tous les exports.'
            ]
          }
        ]
      },
      'appearance-and-print': {
        title: 'Coordonnées, cadre et taille sur papier',
        body: [
          {
            bullets: [
              '**Afficher les coordonnées** gère les repères de rangées et de colonnes. **Cadre de l’échiquier** affiche le fin contour. La bordure des coordonnées et les détails du problème agrandissent l’image ; la taille en centimètres concerne l’échiquier seul.',
              '**Flèches et surbrillances** apparaît si vous avez tracé des marques dans l’éditeur. Décochez-le pour exporter le diagramme sans elles.',
              'L’aperçu reprend l’orientation de l’éditeur. Pour la changer, retournez l’échiquier dans l’éditeur avant d’ouvrir l’export. Le nom des cases ne change pas.',
              'Pour n’avoir que l’échiquier d’un problème Popeye, désactivez **Imprimer les détails du problème sous le diagramme**. Sinon, les détails et la légende sont imprimés dessous. Le SVG garde la notation source dans ses métadonnées.',
              'PNG et JPEG contiennent la résolution d’impression. Le SVG est vectoriel : fixez la largeur dans l’outil de mise en page s’il l’importe à une autre taille.'
            ]
          }
        ]
      },
      'export-settings': {
        title: 'Paramètres d’export',
        body: [
          {
            steps: [
              'Cochez un ou plusieurs **formats** : PNG (sans perte, idéal pour l’impression), JPEG (fichiers plus légers) ou SVG (vectoriel, toute taille).',
              'Choisissez la **qualité** : 1× vaut 300 DPI, 2× 600, 3× 900 et 4× 1200 DPI. Une qualité plus haute augmente les pixels à largeur égale. Le SVG reste vectoriel.',
              'Choisissez la **taille de l’échiquier** imprimé : 4, 6 ou 8 cm, ou saisissez une valeur entre 4 et 8 cm.',
              'Nommez les fichiers si vous le souhaitez. Séparez les noms par des virgules pour nommer chaque format, par exemple `image1, vector1`. Un nom vide devient `chessboard`.',
              'Activez au besoin **Nom du dossier** pour regrouper les fichiers. Chrome et Edge demandent où créer le dossier ; les autres navigateurs le téléchargent en ZIP. Avec plusieurs formats ou un dossier, **Télécharger le ZIP** réunit les fichiers dans une archive.',
              'Appuyez sur **Télécharger**. Si un format échoue, les autres sont tout de même téléchargés et un message explique la cause. L’export par lot a sa propre progression et sa pause.'
            ]
          }
        ]
      },
      'formats-and-sizes': {
        title: 'Formats et tailles',
        body: [
          {
            head: [
              'Qualité',
              'DPI',
              'Échiquier 4 cm',
              'Échiquier 6 cm',
              'Échiquier 8 cm'
            ],
            rows: [
              ['1×', '300', '472 px', '709 px', '945 px'],
              ['2×', '600', '945 px', '1,417 px', '1,890 px'],
              ['3×', '900', '1,417 px', '2,126 px', '2,835 px'],
              ['4×', '1,200', '1,890 px', '2,835 px', '3,780 px']
            ]
          },
          'Les tailles concernent l’échiquier seul ; les coordonnées ajoutent une bordure étroite. Les fichiers PNG et JPEG portent leur DPI : traitements de texte et outils d’impression les placent à la taille choisie. Le SVG contient le dessin des pièces et s’ouvre partout sans autre fichier. Les compositions Popeye peuvent imprimer crédits et légende sous l’échiquier.'
        ]
      },
      'file-delivery': {
        title: 'Fichiers séparés, dossiers et archives ZIP',
        body: [
          'L’indication du nom de fichier donne l’ordre des formats. Avec plusieurs formats, donnez un nom à chacun dans cet ordre ou laissez vide. Retirez les caractères signalés et vérifiez la liste avant de télécharger.',
          '**Télécharger** enregistre des fichiers séparés, sauf si **Nom du dossier** est activé. Dans ce cas, choisissez un dossier parent si le navigateur le permet. **Télécharger le ZIP** réunit tout dans une archive. Si le navigateur bloque les téléchargements répétés, le ZIP est le plus simple.'
        ]
      },
      'copy-instead-of-download': {
        title: 'Copier au lieu de télécharger',
        body: [
          'Le bouton **Copier** au-dessus de l’échiquier place un PNG du diagramme dans le presse-papiers, prêt à coller dans un document, une discussion ou une diapositive.'
        ]
      }
    }
  },
  batch: {
    title: 'Export par lot',
    intro:
      'La page [Avancé](/advanced-fen) exporte jusqu’à 10 positions d’un coup, avec des réglages communs ou individuels. Téléchargez le seul diagramme actif ou tout le lot en ZIP pour une fiche, un article ou un cours.',
    topics: {
      'add-positions': {
        title: 'Ajouter des positions',
        body: [
          {
            bullets: [
              'Ouvrez la page avec **Avancé** au-dessus du champ FEN, ou appuyez sur **Ajouter** dans la barre FEN pour envoyer la position actuelle dans le lot.',
              'Dans **Positions**, collez une FEN, une Fairy FEN ou un problème Popeye par carte. Une nouvelle carte vide apparaît quand toutes sont remplies, jusqu’à 10. Un point vert signale une position valide ; l’icône du presse-papiers colle dans une carte et l’étoile l’ajoute aux favoris.',
              'Chaque carte indique son format ; une carte Popeye résume l’énoncé, les conditions, les pièces et les jumeaux. Un problème Popeye occupe toute la largeur et garde ses sauts de ligne.',
              '**Importer** lit un fichier `.inp`, `.txt` ou `.fen`. **Tout effacer** demande une seconde pression avant de vider le lot.'
            ]
          }
        ]
      },
      'import-and-validation': {
        title: 'Import groupé, doublons et positions invalides',
        body: [
          {
            bullets: [
              'Importez un fichier de 1 Mo au plus : une FEN ou Fairy FEN par ligne, ou des blocs Popeye complets. Le lot ajoute les nouvelles positions valides jusqu’à 10 et signale celles qui sont ignorées.',
              'Les cartes invalides peuvent rester dans la liste pour être corrigées, mais l’aperçu et l’export n’utilisent que les positions valides. Il en va de même pour l’envoi vers LaTeX.',
              'Retirer une carte ne la retire que de ce lot. Une position favorite se gère séparément dans l’historique.'
            ]
          }
        ]
      },
      'preview-and-export': {
        title: 'Aperçu et export',
        body: [
          {
            steps: [
              'Ouvrez **Aperçu / Export** → **Style et aperçu**. Le lecteur fait défiler les positions, automatiquement ou avec les flèches, pour vérifier le lot avant de télécharger.',
              'Choisissez le thème, les cases hachurées et le jeu de pièces de la position affichée. Chaque position peut avoir son style ; **Appliquer à toutes les positions** copie couleurs, pièces, coordonnées, cadre, orientation et paramètres d’export sur toutes.',
              'Dans **Paramètres d’export**, choisissez formats, qualité et taille comme sur la page d’export simple, puis téléchargez le ZIP. Si un fichier échoue, le ZIP contient tous les autres et un message nomme celui qui manque.'
            ]
          }
        ]
      },
      'playback-and-styling': {
        title: 'Lecture, réglages par position et style commun',
        body: [
          'Utilisez « Précédent » ou « Suivant » pour avancer vous-même, ou « Lecture » pour un défilement automatique. L’intervalle se règle en secondes dans la barre. L’échiquier d’aperçu est modifiable et met à jour la position choisie du lot.',
          'Quand **Appliquer à toutes les positions** est désactivé, les changements ne touchent que la position affichée. Activez-le pour appliquer les réglages à tout le lot, puis revérifiez les diagrammes au style particulier. Le compteur indique le diagramme actif.'
        ]
      },
      'smart-file-naming': {
        title: 'Noms de fichiers, diagramme actif et ZIP',
        body: [
          {
            bullets: [
              'Saisissez `Tactic` pour obtenir `Tactic-1`, `Tactic-2`, etc., dans l’ordre du lot.',
              'Saisissez `Sicilian[1-4], Trap[5-6]` pour numéroter le premier groupe de `Sicilian-1` à `Sicilian-4` et le second à partir de `Trap-1`. Le formulaire montre le nom du diagramme actif.',
              '**Télécharger l’active** n’exporte que la position de l’aperçu, dans les formats choisis. **Télécharger le ZIP** réunit toutes les positions valides. Avec plusieurs formats, chaque position donne plusieurs fichiers.'
            ]
          }
        ]
      },
      'send-the-batch-to-latex': {
        title: 'Envoyer le lot vers LaTeX',
        body: [
          'Sous l’aperçu, **Tout ouvrir dans le studio LaTeX** y transmet chaque position valide. Un projet qui ne contient que la position initiale intacte est remplacé ; sinon les positions sont ajoutées à la fin et les doublons ignorés.'
        ]
      }
    }
  },
  latex: {
    title: 'Studio LaTeX',
    intro:
      'Le [Studio LaTeX](/latex) transforme jusqu’à 100 positions en LaTeX pour livres, bulletins et recueils de problèmes. Il écrit le code source dans votre navigateur ; vous le compilez avec pdfLaTeX ou sur Overleaf.',
    topics: {
      workflow: {
        title: 'Déroulement',
        body: [
          {
            steps: [
              'Dans **Diagrammes**, ajoutez les positions et leurs détails.',
              'Dans **Document**, choisissez la mise en page, le style de légende, la taille et le type de sortie.',
              'Dans **Exporter**, vérifiez l’aperçu, puis téléchargez le fichier `.tex` ou copiez le code.',
              'Compilez-le avec les commandes indiquées dans l’onglet Export.'
            ]
          }
        ]
      },
      'diagrams-tab': {
        title: 'Onglet Diagrammes',
        body: [
          {
            bullets: [
              'La liste de gauche montre les diagrammes dans l’ordre d’impression, avec recherche par auteur, énoncé ou FEN.',
              '**Ajouter** ouvre une fenêtre pour des positions issues d’un texte ou d’un fichier. **Depuis l’historique** y ajoute des positions enregistrées.',
              'L’éditeur de droite règle la FEN, le style de légende du diagramme, l’énoncé, la récompense, l’auteur (`Surname, First name`, plusieurs séparés par `;`) et la source. **Utiliser pour tous les diagrammes** les copie sur tous les diagrammes.',
              '**Solution** contient la légende, une remarque et la solution, imprimée dans la section des solutions.',
              'Avec la mise en page « Échiquier annoté », **Marques** accepte des cases comme `e4 d5`, des cases encerclées et des flèches comme `e2-e4 g1-f3`.',
              'Les flèches au-dessus de l’éditeur passent au diagramme précédent ou suivant, le déplacent, le dupliquent ou le suppriment.'
            ]
          }
        ]
      },
      'bulk-import-and-history': {
        title:
          'Ajouter des diagrammes depuis un texte, un fichier, l’historique ou un lot',
        body: [
          {
            bullets: [
              'Ouvrez **Ajouter** pour coller une position ou une liste, ouvrir un fichier ou ajouter la position initiale. La fenêtre indique combien de positions sont reconnues et combien peuvent entrer.',
              'Pour FEN et Fairy FEN, saisissez une position par ligne, avec au besoin des crédits séparés par des barres verticales, par exemple `4k3/8/8/8/8/8/8/4K3 w - - 0 1 | Loyd, Sam | Example | #2`.',
              'Collez des blocs Popeye complets avec leurs sauts de ligne ; auteur, source et énoncé remplissent la légende s’ils existent. Le sélecteur **Depuis l’historique** ajoute des positions enregistrées sans les ressaisir.',
              '**Tout ouvrir dans le studio LaTeX**, dans l’export par lot, envoie les diagrammes valides au projet. Un projet de départ intact est remplacé ; sinon les nouvelles positions sont ajoutées dans la limite de 100 diagrammes.'
            ]
          }
        ]
      },
      'captions-and-metadata': {
        title: 'Crédits des problèmes, légendes des parties et solutions',
        body: [
          'Pour un problème : énoncé, récompense, auteur et source. Les champs étendus comprennent dédicace, d’après, version, conditions et jumeaux. Les légendes de partie ont Blancs, Noirs, tournoi et date. Légende, remarque et solution se saisissent dans **Solution** ; activez **Section Solutions** pour imprimer les solutions à la fin.',
          'Chaque diagramme garde le style de légende du document ou en choisit un autre. N’utilisez **Utiliser pour tous les diagrammes** qu’après avoir vérifié les crédits du diagramme source. Réordonnez avec « avant » et « après » ; l’ordre de la liste est celui de l’impression.'
        ]
      },
      'diagram-marks': {
        title: 'Orientation, surlignages, cercles et flèches par diagramme',
        body: [
          'Là où c’est possible, retournez un diagramme sans récrire la FEN. La mise en page « Diagramme de problème » imprime toujours les Blancs en bas, sans coordonnées, et le nombre de pièces à côté de l’énoncé. Avec **Échiquier annoté**, utilisez des cases comme `e4 d5` pour surligner, `f7` pour un cercle ou des paires comme `e2-e4 g1-f3` pour des flèches. Chaque type a sa couleur. Corrigez les cases et flèches signalées avant d’exporter.',
          'Les échiquiers du document utilisent le style noir et blanc d’impression. L’aperçu montre les signes du paquet sur une feuille ; compilez le code et vérifiez le PDF final avant de publier.'
        ]
      },
      layouts: {
        title: 'Mises en page',
        body: [
          {
            head: ['Mise en page', 'Paquet', 'Idéal pour'],
            rows: [
              [
                'Échiquier classique',
                '`skak`',
                'Diagrammes simples avec coordonnées.'
              ],
              [
                'Échiquier annoté',
                '`chessboard`',
                'Flèches, surlignages, cercles, coordonnées et trait.'
              ],
              [
                'Diagramme de problème',
                '`diagram`',
                'Échiquiers hachurés de recueil avec auteur, source, récompense, énoncé et nombre de pièces. Seule mise en page pour les positions féeriques.'
              ]
            ]
          }
        ]
      },
      'caption-styles': {
        title: 'Styles de légende',
        body: [
          {
            head: ['Style', 'Texte autour de l’échiquier'],
            rows: [
              [
                'Problème',
                'Numéro et crédits en haut ; (blancs+noirs) en bas à gauche, énoncé en bas à droite.'
              ],
              [
                'Étude',
                'Numéro et crédits en haut ; énoncé et nombre de pièces centrés en bas.'
              ],
              [
                'Partie',
                'Blancs, Noirs, tournoi et date au-dessus ; légende et trait au-dessous.'
              ],
              ['Simple', 'Seulement le numéro en haut et l’énoncé en bas.'],
              ['Classique', 'Tout empilé sous l’échiquier.']
            ]
          },
          'L’onglet Document fixe le style par défaut ; chaque diagramme peut en changer.'
        ]
      },
      'document-tab': {
        title: 'Onglet Document',
        body: [
          {
            bullets: [
              '**Taille de l’échiquier** : Minuscule, Petit, Normal ou Grand. **Diagrammes par ligne** : de 1 à 4 selon la mise en page. Une vérification avertit si un échiquier dépasse sa colonne et propose un nombre de colonnes adapté.',
              '**Numéroter les diagrammes** imprime No. 1, No. 2, etc. ; **Section Solutions** liste les solutions à la fin. Les mises en page « Échiquier classique » et « Échiquier annoté » peuvent afficher coordonnées et nombre de pièces ; la seconde propose aussi le marqueur du trait.',
              'Pour un document complet : titre, auteur, papier (A4, A5, Letter), taille de police (10, 11, 12 pt), classe (article, report, book) et marges de 5 à 50 mm.'
            ]
          },
          {
            head: ['Résultat', 'Ce que vous obtenez'],
            rows: [
              [
                'Document',
                'Un fichier .tex complet de \\documentclass à \\end{document}. Il se compile tel quel.'
              ],
              [
                'Extrait',
                'Seulement la ligne \\usepackage et les diagrammes, à coller dans votre document.'
              ],
              [
                'Figure',
                'Un document autonome rogné aux diagrammes, pour une figure PDF.'
              ]
            ]
          }
        ]
      },
      'export-tab': {
        title: 'Onglet Export',
        body: [
          {
            bullets: [
              'Les compteurs montrent le nombre de diagrammes, de lignes et de kilooctets.',
              'Donnez un **nom de fichier**, puis téléchargez le fichier `.tex` avec **Télécharger** ou copiez le code avec **Copier**.',
              '**Aperçu** dessine les diagrammes sur une feuille ; **Code** montre le source avec coloration syntaxique.',
              '**Installer** et **Compiler** montrent les commandes `tlmgr install` et `pdflatex` exactes pour votre mise en page et votre sortie.'
            ]
          }
        ]
      },
      'compile-the-document': {
        title: 'Compiler le document',
        body: [
          {
            bullets: [
              '**Sans rien installer** : créez un projet sur Overleaf, collez la sortie Document et compilez. Utilisez le paquet requis par la mise en page.',
              '**TeX Live ou TinyTeX** : lancez la commande d’installation de l’onglet Export, puis `pdflatex chess-diagrams.tex`.',
              '**MiKTeX** (Windows) installe les paquets manquants à la première utilisation. **MacTeX** (macOS) les contient déjà.',
              'Vérifiez les chemins avec `kpsewhich skak.sty chessboard.sty diagram.sty` ; chaque fichier doit afficher un chemin.'
            ]
          }
        ]
      },
      projects: {
        title: 'Projets',
        body: [
          {
            bullets: [
              'Le projet est enregistré automatiquement dans le navigateur et vous attend à la prochaine visite.',
              '**Projets → Enregistrer le projet** le télécharge en fichier `.json` et **Ouvrir un projet** le recharge. **Nouveau projet** commence un projet vide.',
              '**Annuler** revient sur la suppression d’un diagramme, un nouveau projet ou l’ouverture d’un fichier.'
            ]
          }
        ]
      },
      'project-library': {
        title: 'Projets enregistrés, bibliothèque et JSON',
        body: [
          '**Projets → Projets enregistrés** liste les projets de cet appareil. Changez-y de projet, supprimez-en ou restaurez-en. **Nouveau projet** commence un projet distinct. **Enregistrer le projet** exporte un JSON modifiable ; **Ouvrir un projet** l’importe comme projet distinct. Un fichier `.tex` sert à publier et ne remplace pas une sauvegarde du projet.',
          'Gardez un JSON pour chaque publication à déplacer ou à récupérer. La bibliothèque est propre au navigateur ; se connecter ne transfère pas ces projets sur un autre appareil.'
        ]
      },
      'safe-output': {
        title: 'Sortie sûre',
        body: [
          'Les champs de texte sont échappés pour LaTeX : tapez `#2`, `50%` ou `R&D` tels quels. Les positions invalides sont listées comme ignorées ; corrigez-les avant l’export final. Les champs de détail acceptent 500 caractères et les solutions 2 000.'
        ]
      }
    }
  },
  history: {
    title: 'Historique et favoris',
    intro:
      'ChessViewer retient les positions sur lesquelles vous travaillez. L’[Historique](/fen-history) permet de les retrouver, recharger et classer.',
    topics: {
      lists: {
        title: 'Listes',
        body: [
          {
            bullets: [
              '**Actives** contient vos positions récentes, les plus nouvelles d’abord, sans limite fixe. Elles sont dans l’IndexedDB de ce navigateur.',
              '**Favoris** contient les positions marquées avec Enregistrer ou l’étoile d’une carte. Les favoris ne sont jamais archivés ni supprimés d’office.',
              '**Archives** met de côté les positions anciennes. Réactivez-en une pour la ramener. Rien n’en disparaît sans votre action.'
            ]
          }
        ]
      },
      status: {
        title: 'État',
        body: [
          {
            head: ['Badge', 'Signification'],
            rows: [
              ['Récente', 'Utilisée ces 7 derniers jours'],
              [
                'Vieillissante',
                'Dernière utilisation il y a 7 à moins de 30 jours'
              ],
              ['Ancienne', 'Inutilisée depuis 30 jours ou plus'],
              [
                'Archivées',
                'Les positions concernées, inutilisées depuis 90 jours, passent automatiquement aux archives'
              ]
            ]
          }
        ]
      },
      'autosave-and-duplicates': {
        title: 'Enregistrement automatique et doublons',
        body: [
          {
            bullets: [
              'Pendant l’édition, une carte **Brouillon** par session est mise à jour quelques secondes après votre dernier changement. Trente modifications ne créent jamais trente cartes.',
              'Enregistrer une position déjà présente met à jour sa carte au lieu d’en ajouter une copie. Deux positions sont identiques si pièces, trait, roque et prise en passant concordent ; les compteurs de coups sont ignorés. Pour Popeye, l’énoncé, les conditions et les options sont aussi comparés.',
              '**Enregistrer**, une étoile, un titre ou une note transforment le brouillon en carte permanente que l’enregistrement automatique n’écrase jamais.'
            ]
          }
        ]
      },
      'drafts-versus-move-tree': {
        title: 'Brouillons, cartes permanentes et arbre de coups',
        body: [
          'Un brouillon suit les modifications d’une session. Un enregistrement volontaire, un titre, une note ou une étiquette en font une carte réutilisable. Les modifications suivantes peuvent créer un autre brouillon sans la remplacer. Rouvrir une carte repart de sa position, sans reconstruire l’arbre d’analyse.',
          'Gardez les deux si vous en avez besoin : la position dans l’historique, et l’analyse Stockfish en PGN ou le résultat Popeye en texte depuis le panneau d’analyse.'
        ]
      },
      'find-a-position': {
        title: 'Retrouver une position',
        body: [
          {
            bullets: [
              'Filtrez par **statut**, **type**, **étiquette**, **origine** (Saisie manuelle, Export, Glisser-déposer) et période **Du** / **Au**. Triez par activité récente, date de création ou titre.',
              '**Rechercher** parcourt la FEN, le titre, les notes et les étiquettes, ainsi que l’auteur, le titre, l’énoncé et les conditions des problèmes Popeye.',
              '**Charger** ouvre la position dans l’éditeur : orthodoxe dans Standard, féerique dans Échecs féeriques.'
            ]
          }
        ]
      },
      'card-actions': {
        title: 'Charger, copier, étiqueter et sélectionner',
        body: [
          {
            bullets: [
              '**Charger** ouvre une carte active dans l’éditeur correspondant. L’icône de copie donne sa FEN ou sa notation Popeye. Le crayon modifie titre, notes et étiquettes ; les limites sont de 120 caractères pour le titre, 4 000 pour les notes et 16 étiquettes de 32 caractères au plus.',
              '**Archiver** retire une carte de la liste active. Dans les archives, **Réactiver** la ramène et **Supprimer** la supprime. Supprimer n’est pas la même chose que retirer l’étoile d’un favori.',
              'Les cases à cocher permettent d’agir sur un groupe. Les commandes dépendent de la liste. Exportez les cartes choisies pour un petit transfert, ou tout l’historique comme sauvegarde.'
            ]
          }
        ]
      },
      'details-for-composers': {
        title: 'Détails pour les compositeurs',
        body: [
          {
            bullets: [
              'Chaque carte montre son type, son nombre de pièces et, pour Popeye, l’auteur, le titre, l’énoncé et les conditions.',
              'Avec le crayon, ajoutez vos propres **titre**, **notes** et **étiquettes** : nom de tournoi, idée ou remarque de version.',
              'Sélectionnez des cartes pour les mettre en favoris, archiver, réactiver ou exporter en une fois. **Exporter** enregistre un fichier JSON et **Importer** le fusionne sans écraser les positions existantes.'
            ]
          }
        ]
      },
      'sync-between-devices': {
        title: 'Synchroniser entre appareils',
        body: [
          {
            bullets: [
              'Une fois connecté, chaque carte se synchronise séparément. Des changements de champs différents sur des appareils différents, comme un titre ici et des étiquettes là, sont réunis.',
              'Si le même champ change sur deux appareils avant la synchronisation, tous adoptent la même version et l’autre reste sur la carte. Le badge **Conflit** permet de l’utiliser, de garder une position différente comme carte distincte ou de l’écarter.',
              'L’archivage et la suppression sont suivis, afin qu’une ancienne copie hors ligne ne fasse pas réapparaître une carte supprimée. Archivez une position si vous pensez la réactiver plus tard.'
            ]
          }
        ]
      }
    }
  },
  settings: {
    title: 'Paramètres et compte',
    intro:
      'Les [Paramètres](/settings) réunissent vos préférences, vos données et, une fois connecté, votre compte et sa sécurité.',
    topics: {
      'settings-pages': {
        title: 'Pages des paramètres',
        body: [
          {
            head: ['Page', 'Ce qu’elle gère'],
            rows: [
              [
                'Compte',
                'Nom affiché, détails du compte et synchronisation cloud.'
              ],
              [
                'Apparence et accessibilité',
                'Thème clair, sombre ou système ; contraste normal ou élevé ; mode de vision des couleurs (deutéranopie, protanopie, tritanopie), animations réduites et sensibilité du glisser.'
              ],
              [
                'Style de l’échiquier',
                'Couleurs des cases et jeu de pièces pour l’échiquier et les exports.'
              ],
              [
                'Sécurité',
                'Double authentification, changement de mot de passe, déconnexion de tous les appareils et activité récente. Comptes connectés uniquement.'
              ],
              [
                'Gestion des données',
                'Stockage par catégorie avec son bouton d’effacement, export et import d’une sauvegarde JSON, effacement de l’historique FEN ou de toutes les données.'
              ]
            ]
          }
        ]
      },
      'device-preferences': {
        title: 'Thème, contraste, animations et sensibilité du glisser',
        body: [
          '**Système** suit le thème de votre système. **Contraste élevé** rend les commandes plus faciles à distinguer. Les modes de vision simulent la deutéranopie, la protanopie ou la tritanopie ; les diagrammes exportés ne changent pas. Le style de l’échiquier est indépendant du thème clair ou sombre.',
          'Choisissez les animations du système, réduites ou complètes. La sensibilité va de Faible (ignore les contacts involontaires) à Élevée (saisit plus tôt) ; si le geste est difficile, placez les pièces d’un clic ou d’une touche.'
        ]
      },
      'accounts-and-sync': {
        title: 'Compte et synchronisation',
        body: [
          {
            bullets: [
              'Le compte est facultatif. Créez-en un sur la page [S’inscrire](/auth/sign-up) pour synchroniser historique et paramètres ; à la première connexion, les données locales compatibles peuvent être envoyées. Les fichiers téléchargés et tout l’espace du navigateur ne sont pas transférés.',
              'Les données sont stockées chez Supabase avec une sécurité au niveau des lignes : seul votre compte peut lire ou écrire les vôtres.',
              'Activez la **double authentification** dans Sécurité pour plus de protection. La connexion demande alors un code de votre application d’authentification.',
              'Pour supprimer votre compte et toutes les données cloud, utilisez **Supprimer le compte** dans Compte ou écrivez à {email}.'
            ]
          }
        ]
      },
      'account-management': {
        title: 'Profil, e-mail et récupération du mot de passe',
        body: [
          {
            bullets: [
              'Créez un compte sur la page [S’inscrire](/auth/sign-up), puis vérifiez l’adresse e-mail. Si vous ne pouvez pas vous connecter, ouvrez [Mot de passe oublié](/auth/forgot-password) et suivez le lien reçu pour en choisir un nouveau.',
              'Dans Compte, modifiez le nom affiché avec le crayon. Pour changer d’adresse, utilisez **Modifier l’e-mail** et suivez le lien reçu à la nouvelle. L’ancienne reste valable jusqu’à confirmation.',
              '**Détails du compte** montre le mode de connexion, la date d’inscription, la dernière connexion, l’identifiant utilisateur et l’identifiant de vérification du support. Donnez ce dernier si le support le demande.'
            ]
          }
        ]
      },
      'two-factor-recovery': {
        title: 'Double authentification, codes de récupération et sessions',
        body: [
          {
            bullets: [
              'Activez la double authentification dans **Sécurité**. Ajoutez le compte à une application d’authentification, puis saisissez son code pour terminer.',
              'Gardez les codes de récupération en lieu sûr. Si l’application est indisponible, choisissez le code de récupération à la connexion. Un code utilisé ne sert plus.',
              'Dans **Activité récente**, consultez les derniers événements de sécurité, comme un changement de mot de passe ou une connexion échouée. Si un événement vous est inconnu, utilisez **Se déconnecter partout** et changez de mot de passe.'
            ]
          }
        ]
      },
      backups: {
        title: 'Sauvegardes',
        body: [
          {
            bullets: [
              '**Exporter les données** télécharge une sauvegarde JSON de vos échiquiers, de l’historique et des préférences de ce navigateur.',
              '**Importer les données** restaure une sauvegarde : ses paramètres remplacent les actuels et l’historique est fusionné avec l’existant.',
              'Effacer les données de ce site peut supprimer plus que ce que le compte synchronise. Exportez d’abord une sauvegarde et enregistrez vos projets LaTeX séparément.'
            ]
          }
        ]
      },
      'backup-scope': {
        title: 'Ce que contiennent la sauvegarde et la synchronisation',
        body: [
          {
            head: ['Élément', 'Comment le garder ou le transférer'],
            rows: [
              [
                'Historique et favoris',
                'Synchronisation du compte, JSON de l’historique ou Paramètres → Exporter les données.'
              ],
              [
                'Préférences prises en charge',
                'Synchronisation du compte ou sauvegarde JSON des paramètres.'
              ],
              [
                'Projets LaTeX',
                'Enregistrez le JSON de chaque projet. La bibliothèque de projets n’est pas synchronisée avec le compte.'
              ],
              [
                'Évaluations des moteurs',
                'Cache local. Enregistrez les résultats importants avec le téléchargement de l’analyse.'
              ],
              [
                'Fichiers PNG, JPEG, SVG et ZIP',
                'Conservez les fichiers téléchargés dans vos dossiers ou votre sauvegarde.'
              ]
            ]
          },
          'L’import accepte des sauvegardes JSON jusqu’à 64 Mo. Rechargez la page après avoir restauré les paramètres ou effacé une catégorie, pour que l’application relise ses préférences. Effacer **Échiquier et affichage** supprime aussi les résultats des moteurs en cache. Faites une sauvegarde avant d’effacer.'
        ]
      }
    }
  },
  notation: {
    title: 'Notation des positions',
    intro:
      'La FEN décrit une position orthodoxe, la Fairy FEN y ajoute des symboles et la saisie Popeye conserve une composition entière avec ses règles et crédits.',
    topics: {
      'fen-fields': {
        title: 'Les six champs FEN',
        body: [
          { pre: START_POSITION },
          {
            head: ['Champ', 'Ce qu’il faut saisir'],
            rows: [
              [
                '1. Placement',
                'Huit rangées séparées par /, de la 8 à la 1. Lisez chacune de a à h. Les chiffres 1–8 indiquent des cases vides consécutives.'
              ],
              ['2. Trait', '`w / b`'],
              [
                '3. Roque',
                'K et Q sont le petit et le grand roque des Blancs ; k et q ceux des Noirs. Mettez - s’il n’y en a pas.'
              ],
              [
                '4. Prise en passant',
                'La case visée sur la rangée 3 ou 6, ou -. C’est la case traversée, pas celle où se trouve le pion.'
              ],
              [
                '5. Compteur de demi-coups',
                'Demi-coups depuis une prise ou un coup de pion ; commence à 0.'
              ],
              [
                '6. Numéro du coup',
                'Commence à 1 et augmente après le coup des Noirs.'
              ]
            ]
          },
          'Utilisez `K Q R B N P` pour les Blancs et `k q r b n p` pour les Noirs. Le placement seul suffit pour un diagramme ; `w - - 0 1` est alors ajouté. Si vous donnez d’autres informations, remplissez les six champs. L’éditeur accepte des positions d’illustration même si le moteur ne peut pas les analyser comme position de partie.'
        ]
      },
      'worked-examples': {
        title: 'Exemples expliqués',
        body: [
          'Ici, le pion blanc est en e5, le pion noir en d5 après un pas de deux cases, et les Blancs peuvent prendre en d6. Collez cette ligne dans l’éditeur pour voir les champs.',
          { pre: EN_PASSANT_POSITION },
          'Dans cet exemple de Fairy FEN, `-*2Q` est une seule case : une Dame neutre tournée de 180° en e5. Elle ne porte aucune règle de marche.',
          { pre: FAIRY_POSITION }
        ]
      },
      'choose-notation': {
        title: 'FEN, Fairy FEN, Popeye et PGN',
        body: [
          {
            head: ['Format', 'Ce qu’il conserve', 'Où l’utiliser'],
            rows: [
              [
                'FEN',
                'Une position orthodoxe et ses informations de coup.',
                'Standard, Historique, export d’images, lot, LaTeX.'
              ],
              [
                'Fairy FEN',
                'Une position avec signes neutres, tournés ou marqueurs.',
                'Studio d’échecs féeriques, Historique, export d’images, lot, LaTeX avec la mise en page féerique.'
              ],
              [
                'Popeye .inp, Olive .olv',
                'Règles du problème, pièces nommées, attributs, jumeaux et crédits avec la position.',
                'Studio d’échecs féeriques (Popeye) et imports de diagrammes compatibles.'
              ],
              [
                'PGN',
                'Une suite de coups, avec variantes et annotations éventuelles.',
                'À télécharger depuis l’analyse Stockfish. Le champ FEN attend une position, pas un PGN.'
              ]
            ]
          },
          'La Fairy FEN de ChessViewer est une notation de diagramme. La FEN de variantes de Fairy-Stockfish suit une autre convention ; des lettres quelconques ne définissent pas ici une pièce nommée.'
        ]
      },
      'input-limits': {
        title: 'Validation et limites de saisie',
        body: [
          {
            bullets: [
              'Chaque rangée doit totaliser huit cases. Vérifiez les sept barres obliques et la casse des lettres.',
              'Le trait est `w` ou `b`. Les lettres de roque ne se répètent pas ; la prise en passant est `-` ou une colonne de a à h suivie de 3 ou 6.',
              'Le compteur de demi-coups est un entier positif ou nul. Le numéro du coup vaut au moins 1.',
              'Les limites sont de 93 caractères pour une FEN, 285 pour une Fairy FEN et 32 768 pour un problème Popeye. Les boutons **Importer** ont leurs propres limites de taille.'
            ]
          },
          'Dans une déclaration `Pieces` de Popeye, `S` est le Cavalier et `N` le Noctambule. En FEN ou Fairy FEN, le Cavalier est `N`. Voir [Fichiers Popeye](/docs/fairy-chess) pour un exemple à importer.'
        ]
      }
    }
  },
  shortcuts: {
    title: 'Clavier et tactile',
    intro:
      'Chaque éditeur fonctionne sans souris. Sous macOS, utilisez [[Cmd]] là où le tableau indique [[Ctrl]]. Les raccourcis sont ignorés pendant la saisie de texte.',
    topics: {
      editor: {
        title: 'Éditeur',
        body: [
          {
            head: ['Touches', 'Action'],
            rows: [
              ['[[Ctrl]] + [[Z]]', 'Annuler'],
              ['[[Ctrl]] + [[Y]] ou [[Ctrl]] + [[Shift]] + [[Z]]', 'Rétablir'],
              ['[[←]] et [[→]], analyse ouverte', 'Coup précédent et suivant'],
              ['[[↑]] et [[↓]], analyse ouverte', 'Début et fin de la ligne'],
              ['[[F]]', 'Retourner l’échiquier'],
              ['[[Delete]] ou [[Backspace]]', 'Retirer la pièce choisie'],
              ['[[Esc]]', 'Annuler la sélection ou fermer une fenêtre']
            ]
          }
        ]
      },
      board: {
        title: 'Échiquier',
        body: [
          {
            head: ['Touches', 'Action'],
            rows: [
              ['[[Tab]]', 'Placer le focus sur l’échiquier'],
              ['Flèches', 'Déplacer le curseur de case en case'],
              [
                '[[Enter]] ou [[Space]]',
                'Prendre la pièce sous le curseur, puis la poser'
              ],
              [
                '[[Delete]] ou [[Backspace]]',
                'Retirer la pièce sous le curseur'
              ],
              ['[[Esc]]', 'Remettre la pièce prise à sa place']
            ]
          },
          'Un lecteur d’écran annonce la position entière et chaque changement. Une pièce de la palette se prend avec [[Enter]] et se pose sur l’échiquier avec les mêmes touches.'
        ]
      },
      palette: {
        title: 'Raccourcis de la palette',
        body: [
          {
            head: ['Touches', 'Action'],
            rows: [
              [
                '1–6',
                'Choisir Roi, Dame, Tour, Fou, Cavalier, Pion. La couleur actuelle est conservée.'
              ],
              [
                '7–0 en féerique',
                'Choisir cercle, croix, carré, triangle (7, 8, 9, 0). L’astérisque et le pion de dames sont dans la palette.'
              ],
              [
                'C / Shift+C',
                'Couleur suivante / précédente. Le féerique ajoute Neutre.'
              ],
              [
                'R / Shift+R en féerique',
                'Tourner le symbole choisi dans le sens horaire / inverse.'
              ],
              [
                'Shift+F10 sur un coup',
                'Ouvrir le menu de variantes et d’annotations du coup.'
              ]
            ]
          },
          'Un raccourci de palette place le focus sur l’échiquier. Posez la pièce avec les flèches et Enter ou Space.'
        ]
      },
      'touch-and-pointer': {
        title: 'Tactile, souris et clavier',
        body: [
          {
            bullets: [
              'Touchez ou cliquez une pièce de la palette, puis une case. Pour déplacer une pièce de l’échiquier, choisissez-la, puis sa destination. Choisissez de nouveau le départ pour annuler. Une pièce de la palette peut être posée plusieurs fois.',
              'Les modes Surligner et Flèche fonctionnent au clic, au toucher ou au clavier. Glisser n’est jamais obligatoire, ni pour les pièces ni pour les flèches.',
              'Tab passe d’une commande à l’autre, Shift+Tab revient. L’échiquier est un seul arrêt ; les flèches y parcourent les cases selon l’orientation affichée. Le défilement normal reprend quand le focus quitte l’échiquier ou les autres champs à flèches.',
              'Escape ferme une fenêtre ou quitte un outil. Le focus revient à la commande qui l’avait ouverte. Voir [Apparence et accessibilité](/settings?tab=appearance) pour le contraste, les animations et la sensibilité tactile.'
            ]
          }
        ]
      }
    }
  },
  troubleshooting: {
    title: 'Dépannage',
    intro:
      'Trouvez une solution d’après ce que vous voyez à l’écran. Suivez les étapes avec les commandes citées.',
    topics: {
      'board-does-not-update': {
        title: 'L’échiquier ne se met pas à jour ou une pièce ne bouge pas',
        body: [
          {
            bullets: [
              'Si la notation est invalide, l’échiquier peut montrer la dernière position valide. Lisez l’erreur sous le champ et consultez les [six champs FEN](/docs/notation).',
              'Vérifiez le trait et si **Appliquer les règles** est activé. Désactivez-le à côté de l’échiquier, ou dans les paramètres du moteur si l’analyse est ouverte. Appuyez sur [[Escape]] pour quitter les modes Effacer, Surligner ou Flèche avant de déplacer des pièces.',
              'Si glisser fait défiler la page, touchez la pièce puis sa destination, ou utilisez les [commandes au clavier](/docs/shortcuts). La [Sensibilité du glisser](/settings?tab=appearance) règle la facilité de démarrage du glisser.'
            ]
          }
        ]
      },
      'engine-does-not-start': {
        title: 'Le moteur ne démarre pas ou donne des résultats incomplets',
        body: [
          {
            bullets: [
              'Vérifiez l’interrupteur du panneau et laissez les fichiers du moteur se télécharger à la première utilisation. En cas d’échec, réessayez avec une connexion stable.',
              'Stockfish attend une position orthodoxe analysable. Vérifiez les Rois, les pions, le trait et les informations de coup. Pour une composition féerique, ouvrez le studio d’échecs féeriques et appliquez le problème avant de lancer Popeye.',
              'Si une recherche Popeye est incomplète, vérifiez sa limite de temps. Une erreur n’est pas une recherche terminée sans solution. Partez d’un énoncé simple, puis ajoutez conditions et options une à une pour isoler la cause.',
              'Si l’appareil peine, commencez avec moins de temps, de variantes ou de mémoire. Voir [paramètres et résultats des moteurs](/docs/engines).'
            ]
          }
        ]
      },
      'popeye-import-problems': {
        title: 'Un fichier Popeye ne se charge pas ou ne se résout pas',
        body: [
          {
            bullets: [
              'Vérifiez que le fichier contient des blocs complets et ne dépasse pas 1 Mo. S’il a plusieurs problèmes, choisissez-en un autre si l’actuel utilise des pièces que l’éditeur ne peut pas afficher.',
              'Un diagramme affichable peut contenir des instructions non prises en charge ou des paramètres invalides. Écrivez le nom complet de la condition ou de l’option au lieu d’un préfixe ambigu. Dans les pièces Popeye, vérifiez `S` pour le Cavalier et `N` pour le Noctambule.',
              'Le formulaire **Problème** ne change pas l’échiquier avant **Appliquer à l’échiquier**. Pour de vraies règles de marche, choisissez une pièce nommée au lieu de tourner un symbole.'
            ]
          }
        ]
      },
      'clipboard-and-downloads': {
        title: 'Presse-papiers, téléchargements ou dossiers bloqués',
        body: [
          {
            bullets: [
              'Collez le texte avec [[Ctrl]]/[[Cmd]] + [[V]] si le bouton ne peut pas lire le presse-papiers. Si la copie d’image est impossible, téléchargez un PNG ; pour partager, sélectionnez et copiez le lien affiché.',
              'Si le navigateur bloque plusieurs téléchargements, choisissez **Télécharger le ZIP**. Sans accès aux dossiers, extrayez le ZIP où vous voulez.',
              'Si l’échiquier imprimé n’a pas la bonne taille, désactivez l’ajustement à la page dans la fenêtre d’impression et vérifiez la largeur dans l’outil de mise en page. Pour le SVG, fixez-la dans cet outil.'
            ]
          }
        ]
      },
      'latex-compile-errors': {
        title: 'LaTeX ignore un échiquier ou ne compile pas',
        body: [
          {
            bullets: [
              'Cherchez une notation invalide dans la liste des diagrammes ignorés. Pour une position féerique, choisissez **Diagramme de problème** ; exportez une image si le dessin exact d’un symbole compte.',
              'Compilez un **Document** directement. Insérez un **Extrait** ou une **Figure** dans un document existant et ajoutez les paquets requis à son préambule.',
              'S’il manque un paquet, utilisez la commande d’installation de l’onglet Export. Si les échiquiers dépassent les colonnes, réduisez leur taille ou le nombre de colonnes, ou élargissez la zone imprimable.'
            ]
          }
        ]
      },
      'missing-work': {
        title: 'Des positions, projets ou préférences ont disparu',
        body: [
          {
            bullets: [
              'Vérifiez le profil du navigateur, l’adresse du site et, pour un historique synchronisé, le compte. Avant de conclure à une perte, effacez les filtres de l’historique et regardez dans **Favoris** et **Archives**.',
              'Ouvrez **Projets → Projets enregistrés** dans le studio LaTeX pour revenir à un projet enregistré, ou restaurez-le depuis un fichier JSON. Exportez les projets séparément avant d’effacer les données du navigateur.',
              'En cas de conflit de synchronisation, ouvrez le badge **Conflit** de la carte. Gardez les deux positions si elles sont utiles. Voir [sauvegarde et récupération](/docs/settings).'
            ]
          }
        ]
      }
    }
  }
};
