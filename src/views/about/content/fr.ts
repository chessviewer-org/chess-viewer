import type { AboutText } from '@/views/about/aboutText';

export const aboutText: AboutText = {
  page: {
    title: 'À propos de ChessViewer',
    content: 'Contenu de la rubrique',
    sections: 'Sections « À propos »',
    loading: 'Chargement du journal…',
    groups: { project: 'Projet', help: 'Aide', community: 'Communauté' },
    tabs: {
      about: 'À propos de ChessViewer',
      changelog: 'Modifications',
      privacy: 'Confidentialité',
      faq: 'FAQ',
      contact: 'Contact',
      contribute: 'Contribuer',
      donate: 'Faire un don',
      thanks: 'Remerciements'
    }
  },
  about: {
    lead: 'ChessViewer est un outil gratuit pour composer des positions d’échecs, orthodoxes ou féeriques, et en faire des images de qualité pour l’impression ou l’écran, ou du LaTeX pour un livre. Placez les pièces, choisissez un style et téléchargez. Rien à installer, pas d’inscription : tout fonctionne dans votre navigateur.',
    why: {
      title: 'Pourquoi cet outil ?',
      body: [
        'Il vous faut un diagramme propre pour un livre, un article, une vidéo YouTube ou une fiche d’exercices ? ChessViewer est fait pour cela : il transforme votre position en un diagramme aussi net que possible. Pour vérifier une position, Stockfish analyse les échecs orthodoxes et Popeye résout les problèmes féeriques, tous deux dans votre navigateur. Il ne joue pas de partie contre vous.',
        'Et il est entièrement gratuit : pas de publicité, pas de code qui vous suit en arrière-plan, pas de fenêtre « Passez à Premium ».'
      ]
    },
    audience: {
      title: 'À qui s’adresse-t-il ?',
      items: [
        '**Enseignants et entraîneurs :** préparer des fiches ou des diapositives pour les élèves.',
        '**Auteurs et blogueurs :** ajouter à leurs articles ou livres des images de qualité d’impression (haute résolution).',
        '**Vidéastes et streamers :** créer des images d’échiquier pour leurs miniatures.',
        '**Compositeurs de problèmes :** créer des problèmes féeriques avec les pièces et conditions de Popeye, les vérifier avec le solveur et les préparer pour l’impression.',
        '**Développeurs :** transformer une FEN en image sans complication.'
      ]
    },
    features: {
      title: 'Que peut-on faire ?',
      items: [
        '**Commandes simples.** Prenez une pièce et posez-la où vous voulez. Retournez l’échiquier, affichez ou masquez les coordonnées : tout fonctionne comme prévu.',
        '**Prise en charge de la FEN.** Vous avez déjà une FEN ? Collez-la et l’échiquier se met à jour aussitôt. En cas de problème, ChessViewer le signale avant l’export.',
        '**Vraie qualité.** [Exportez un diagramme](/export) en PNG, JPEG ou SVG. La qualité peut monter à 1200 DPI, le niveau d’une imprimerie.',
        '**Export par lot.** Plusieurs positions pour une fiche ou un article ? Collez jusqu’à 10 FEN dans l’[export par lot](/advanced-fen) et téléchargez toutes les images dans un seul ZIP.',
        '**Échecs féeriques.** Pièces neutres et tournées, 162 pièces nommées de Popeye, toutes ses conditions et options, import et export de fichiers Popeye, et Popeye 4.103 pour résoudre le problème.',
        '**Studio LaTeX.** Transformez jusqu’à 100 positions en LaTeX pour livres et bulletins, avec crédits, énoncés et solutions.',
        '**Analyse par ordinateur.** Stockfish 18 ou 19 pour les positions orthodoxes, avec variantes candidates et arbre de coups ; tout le calcul reste sur votre appareil.',
        '**Votre style.** Adaptez les couleurs de l’échiquier et les pièces à votre travail.',
        '**Enregistrement automatique.** Rien ne se perd : les positions sont enregistrées dans l’historique de cet appareil. Cherchez-les, étiquetez-les, mettez-les en favoris et reprenez quand vous voulez.',
        '**Recherche en base.** Une position a-t-elle déjà été jouée ? Vérifiez une position orthodoxe sur Lichess et ChessDB en un clic, ou ouvrez une recherche préremplie sur PDB et YACPDB (tous deux demandent une connexion sur leur site).'
      ]
    },
    account: {
      title: 'Faut-il s’inscrire ?',
      body: [
        'Non. Ouvrez le site et commencez : tout reste dans votre navigateur. Avec un compte, vos positions et paramètres se synchronisent entre téléphone et ordinateur. Vos données sont protégées ligne par ligne dans la base : seul votre compte peut lire les vôtres. Vous pouvez aussi activer la double authentification.'
      ]
    },
    idea: {
      title: 'L’idée de départ',
      body: [
        'ChessViewer a d’abord été créé pour une seule personne : faire vite un diagramme correct sans se battre avec un logiciel d’images ni payer un programme trop chargé. D’autres avaient le même besoin ; le code a donc été ouvert et mis à la disposition de tous.',
        'Il n’y a ni entreprise ni investisseur derrière. Vos données ne sont vendues à personne, il n’y a pas de cookies de suivi et rien n’est payant. Tout le code est sur GitHub : lisez-le, lancez-le chez vous ou proposez une contribution.'
      ]
    },
    glance: {
      title: 'En bref',
      license: 'Licence',
      source: 'Code source',
      account: 'Compte et synchronisation',
      accountValue: 'Facultatif : vos données, votre navigateur'
    }
  },
  contact: {
    lead: 'Si vous voulez nous écrire au sujet du projet, le bon canal facilite la vie de tous. En bref : GitHub pour les sujets techniques utiles à d’autres, l’e-mail pour ce qui ne concerne que vous.',
    bug: {
      title: 'Un bug ou une idée ?',
      body: [
        'Quelque chose ne marche pas, ou vous pensez « ce serait bien s’il faisait aussi cela » ? Le mieux est d’ouvrir une issue sur GitHub. Pour un bug, indiquez votre navigateur et décrivez pas à pas ce qui s’est passé. Plus vous donnez de détails, plus vite nous pourrons le corriger.'
      ],
      action: 'Ouvrir une issue sur GitHub'
    },
    question: {
      title: 'Une question ou un sujet à discuter ?',
      body: [
        'Pour les questions et idées générales qui ne sont pas des bugs, comme « comment faire ceci ? » ou « et si on ajoutait cela ? », GitHub Discussions convient mieux. C’est un forum ouvert : votre question et sa réponse aideront ensuite d’autres personnes dans le même cas.'
      ],
      action: 'Lancer une discussion'
    },
    email: {
      title: 'Questions personnelles (e-mail)',
      body: [
        'Si le sujet ne concerne que vous (problème de compte, demande de suppression ou question personnelle à ne pas rendre publique), écrivez-nous directement. Nous essayons de lire et de répondre au plus vite.'
      ]
    },
    security: {
      title: 'Une faille de sécurité grave ?',
      body: [
        'Si vous avez trouvé une faille grave, ne la publiez nulle part, pas même sur GitHub. Nous devons la corriger avant que quelqu’un l’exploite. Envoyez les signalements de sécurité directement à notre adresse ; nous les prenons très au sérieux et agirons au plus vite.'
      ],
      action: 'Signaler en privé par e-mail'
    }
  },
  contribute: {
    lead: 'ChessViewer est entièrement open source et se développe au grand jour. Le code est sur GitHub : chacun peut le lire, le lancer sur sa machine et l’améliorer. Si vous avez toujours voulu contribuer à un vrai projet que des gens utilisent, c’est un bon point de départ.',
    tech: {
      title: 'La technique (code source)',
      body: [
        'L’architecture est simple et moderne : Preact et TypeScript, assemblés avec Vite, mis en forme avec Sass. Supabase s’occupe de la connexion et de la synchronisation. Le code est assez bien documenté pour s’y retrouver rapidement.',
        'Vous pouvez cloner le projet et le lancer chez vous avec une seule commande. Aucune fonction essentielle, comme l’échiquier, n’a besoin d’une clé API cachée. Les clés Supabase ne servent qu’à la connexion et au cloud, et même celles-ci sont facultatives.'
      ],
      source: 'Voir le code sur GitHub',
      docs: 'Lire la documentation'
    },
    license: {
      title: 'Licence',
      body: [
        'Le code de l’application ChessViewer est sous **{license}**. En bref, vous pouvez l’utiliser, l’étudier, le modifier et le partager librement, mais si vous exploitez une version modifiée, vous devez publier son code source sous la même licence.',
        'Les moteurs, polices, icônes et dessins de pièces inclus ont leurs propres conditions. Voir les [licences tierces](/licenses/README.md).'
      ],
      action: 'Lire la licence'
    },
    help: {
      title: 'Comment aider',
      code: '**Écrire du code.** Parcourez les issues ouvertes, choisissez-en une et ouvrez une pull request. Le guide explique l’installation locale et les conventions du code. Les premières contributions sont bienvenues : des issues sont signalées pour cela.',
      bugs: '**Signaler des bugs.** Un rapport clair et reproductible est l’une des choses les plus utiles. Indiquez votre navigateur, ce que vous faisiez, ce que vous attendiez et ce qui s’est passé. Les captures d’écran aident.',
      docs: '**Améliorer la documentation.** Si un point est obscur, absent ou faux, corrigez-le. Les petites améliorations s’additionnent et aident tous ceux qui viendront ensuite.',
      share:
        '**En parler.** Si ChessViewer vous a fait gagner du temps, dites-le à un entraîneur, à un blogueur d’échecs ou à un enseignant qui prépare des fiches. C’est ainsi que grandissent les petits outils open source.',
      guide: 'Guide de contribution',
      issues: 'Parcourir les issues ouvertes'
    }
  },
  donate: {
    lead: 'D’abord l’essentiel : ChessViewer est entièrement gratuit et le restera toujours. Pas de publicité, pas d’abonnement « Premium », pas de fonction cachée derrière un paiement. Si l’outil vous a fait gagner du temps et que vous voulez soutenir le projet, nous en serons sincèrement heureux. Mais ce n’est jamais exigé ni attendu.',
    why: {
      title: 'Pourquoi accepter des dons ?',
      body: [
        'En toute franchise, nous ne payons aujourd’hui que le nom de domaine, de notre poche ; tout le reste fonctionne avec des offres gratuites. Mais si le projet grandit, l’offre gratuite de la base de données finira par être pleine et il faudra passer à une offre payante. Chaque petit don aide à couvrir le coût actuel du domaine et les futurs frais de base de données et de serveur.'
      ]
    },
    crypto: {
      title: 'Donner en cryptomonnaie',
      body: [
        'Choisissez le réseau correspondant et vérifiez l’adresse avant l’envoi.'
      ],
      copy: 'Copier l’adresse du portefeuille {wallet}',
      copyLabel:
        'Copier l’adresse du portefeuille {wallet} dans le presse-papiers',
      copied: 'Adresse du portefeuille {wallet} copiée',
      failed: 'Impossible de copier l’adresse'
    },
    other: {
      title: 'D’autres façons d’aider, gratuitement',
      body: [
        'L’argent n’est pas la seule aide possible. Écrire du code, bien décrire les bugs, améliorer la documentation ou simplement parler de l’outil à d’autres joueurs d’échecs compte vraiment.'
      ],
      code: 'Contribuez sur GitHub.',
      share:
        'Partagez ChessViewer avec ceux qui créent des diagrammes d’échecs.',
      action: 'Voir le projet sur GitHub'
    }
  },
  faq: {
    title: 'Questions fréquentes',
    lead: 'Réponses aux questions les plus courantes sur ChessViewer. Si la vôtre n’y est pas, posez-la dans les [issues GitHub]({issues}) ou écrivez à {email}.',
    items: [
      {
        q: 'Que fait ChessViewer exactement ?',
        a: 'Composez une position d’échecs, choisissez son style et exportez-la pour l’impression ou l’écran. Vous pouvez aussi analyser les positions orthodoxes avec Stockfish ou résoudre des compositions féeriques avec Popeye, directement dans le navigateur.'
      },
      {
        q: 'Faut-il s’inscrire pour l’utiliser ?',
        a: 'Non. Toutes les fonctions marchent sans compte. Vos positions, votre historique de recherche et vos réglages de style sont enregistrés sur votre appareil (dans le navigateur). Un compte n’est utile que si vous voulez retrouver ces données sur plusieurs appareils, par exemple un ordinateur et un téléphone.'
      },
      {
        q: 'Est-ce vraiment entièrement gratuit ?',
        a: 'Oui, de bout en bout. Pas de « version d’essai », pas de « fonction Premium », pas de publicité à l’écran. Toutes les fonctions sont gratuites pour tous. ChessViewer est open source et tout le code est sur GitHub.'
      },
      {
        q: 'Dans quels formats et tailles puis-je télécharger les images ?',
        a: 'PNG, JPEG et SVG. Pour PNG et JPEG, vous pouvez fixer la taille physique en centimètres et monter la qualité jusqu’à 1200 DPI, le niveau d’une imprimerie. Le diagramme reste net à l’écran comme sur papier. Vous pouvez aussi le copier dans le presse-papiers au lieu de le télécharger.'
      },
      {
        q: 'Comment mettre une position sur l’échiquier ?',
        a: 'Deux moyens simples : glisser les pièces de la palette sur l’échiquier, ou coller une FEN dans le champ prévu. ChessViewer la vérifie aussitôt et affiche la position dès qu’elle est valide ; sinon, il indique le problème.'
      },
      {
        q: 'Puis-je télécharger plusieurs positions à la fois (export par lot) ?',
        a: 'Oui ! Rendez-vous sur la page Advanced. Collez jusqu’à 10 FEN, choisissez un style et recevez toutes les images dans un seul ZIP. Vous pouvez aussi envoyer tout le lot au studio LaTeX pour un livre ou un cours.'
      },
      {
        q: 'Puis-je utiliser mes images à des fins commerciales ?',
        a: 'ChessViewer et toutes ses fonctions sont gratuits. La position et les annotations que vous créez vous appartiennent ; les images exportées contiennent aussi des dessins de pièces soumis à leurs propres conditions. CC BY 4.0 autorise l’usage commercial avec attribution. CC BY-NC-SA 4.0 autorise l’usage non commercial ; un usage commercial exige une autorisation séparée. Vérifiez les [licences des jeux de pièces](/piece/ATTRIBUTION.md) avant de publier.'
      },
      {
        q: 'Pourquoi le site ralentit-il avec de très grandes images ?',
        a: 'Une image à 1200 DPI est un calcul lourd qui sollicite beaucoup la mémoire (RAM) et le processeur. L’export fait des pauses entre les étapes pour que la page reste réactive, et vous pouvez le suspendre ou l’annuler, mais les grandes images prennent tout de même un moment. Si votre navigateur peine, baissez d’un cran la qualité ou la taille de l’échiquier.'
      },
      {
        q: 'Quels navigateurs sont pris en charge ?',
        a: 'Les versions actuelles de Chrome, Edge, Firefox et Safari. Safari et les téléphones limitent la taille des images ; les très grands exports y sont donc réduits. Pour les gros travaux d’impression, Chrome, Edge ou Firefox sur ordinateur offrent le plus de marge.'
      },
      {
        q: 'Puis-je installer ChessViewer comme application ?',
        a: 'Utilisez la commande « Ajouter à l’écran d’accueil » ou « Installer la page comme application » de votre navigateur si elle existe. Une connexion est nécessaire pour charger le site ; les diagrammes sont modifiés localement dans votre navigateur.'
      },
      {
        q: 'Qu’est-ce qu’une FEN ?',
        a: 'La FEN (Forsyth-Edwards Notation) est le format standard qui résume toute position d’échecs en une courte ligne lisible par les ordinateurs et les programmes. Elle indique la place de chaque pièce, le trait et quelques autres détails. Une position ressemble à ceci : `rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1`. Tous les sites et bases d’échecs acceptent la FEN.'
      }
    ]
  },
  privacy: {
    lead: 'ChessViewer repose sur une idée simple et transparente : vos informations personnelles et ce que vous faites ici ne nous regardent pas. Tout se passe dans votre navigateur. Il n’y a ni publicité, ni cookies de suivi, ni pixels publicitaires. Sans compte, vos positions restent sur votre appareil ; la seule exception est une recherche en base que vous lancez vous-même.',
    cards: [
      {
        title: 'Que reste-t-il sur votre appareil (local) ?',
        body: [
          'Vos positions, arbres de coups, favoris, couleurs d’échiquier et réglages de style sont conservés dans le stockage local du navigateur. L’historique FEN et les résultats des moteurs sont dans son IndexedDB. L’édition, l’export et l’analyse s’exécutent sur votre appareil ; aucune image, position ni résultat n’est envoyé à un serveur extérieur pour être rendu ou analysé.',
          'En bref, tant que vous ne créez pas de compte et ne lancez pas de recherche en base, vos positions, réglages et résultats ne quittent pas votre navigateur. Nous ne recevons que le comptage anonyme des visites décrit ci-dessous.'
        ]
      },
      {
        title: 'Ni cookies de suivi, ni publicité',
        body: [
          'Il n’y a ni cookies publicitaires ni pixels de suivi en arrière-plan. ChessViewer n’utilise le stockage du navigateur que pour fonctionner : il retient votre historique pour vous éviter de repartir de zéro à chaque visite.',
          'Pour savoir si le site est utilisé, nous comptons les visites avec Cloudflare Web Analytics. Il ne pose pas de cookies, n’utilise pas le stockage du navigateur et ne relève pas votre empreinte numérique. Il ne nous montre que des totaux, comme le nombre de visites d’une page et leurs pays d’origine. Il ne voit jamais vos positions ni vos exports : les liens partagés placent la position après le # de l’adresse, une partie que le navigateur n’envoie à aucun serveur.',
          'Nous tenons aussi notre propre comptage quotidien anonyme. À l’ouverture du site, votre navigateur envoie une seule requête vide. Notre serveur transforme votre adresse réseau en un code irréversible à l’aide d’une clé aléatoire qui change chaque jour, uniquement pour ne pas vous compter deux fois. Le compteur ne conserve jamais l’adresse elle-même. Peu après minuit UTC, les codes et la clé du jour sont supprimés ; il ne reste que trois valeurs : la date, le nombre de visiteurs et le nombre de visites. Personne ne peut être reconnu d’un jour à l’autre.'
        ]
      },
      {
        title: 'Comptes facultatifs et synchronisation',
        body: [
          'Répétons-le : aucun compte n’est nécessaire. En créer un n’a de sens que pour synchroniser paramètres et historique entre appareils, par exemple du téléphone à l’ordinateur. C’est l’unique raison d’être des comptes.',
          'Une fois connecté, vos données se synchronisent avec le cloud par Supabase. Chaque table est protégée ligne par ligne : les autres utilisateurs ne peuvent ni lire ni modifier vos données. Comme pour tout service hébergé, la base elle-même est exploitée par Supabase et administrée par le projet.',
          'La copie de votre navigateur reste toujours la principale. Le cloud n’est qu’un confort en plus. Si la connexion est coupée pendant que la page est ouverte, vos données locales restent intactes et se synchronisent plus tard.'
        ]
      },
      {
        title: 'Comment votre compte est-il protégé ?',
        body: [
          'La connexion et le stockage passent directement par Supabase. Pour plus de protection, vous pouvez activer la double authentification (2FA) ; nous la recommandons vivement.'
        ]
      },
      {
        title: 'Recherches dans des bases externes',
        body: [
          'Si vous appuyez sur **Rechercher** sous l’échiquier, la FEN de cette position orthodoxe est envoyée au service de recherche de ChessViewer, qui interroge Lichess et ChessDB pour vous. Votre historique et votre compte n’y figurent jamais, et les positions féeriques ne sont jamais envoyées. Le site ne lance jamais de recherche de lui-même en arrière-plan.',
          'Pour écarter les robots, une vérification Cloudflare Turnstile peut être demandée avant une recherche. Le service ne conserve votre adresse IP que sous forme de hachage à sens unique, avec le user agent du navigateur, pour retenir cette vérification 24 heures et limiter le nombre de requêtes ; les entrées inutilisées sont supprimées après 180 jours. Une recherche enregistre aussi un identifiant aléatoire dans votre navigateur, qui sert uniquement à limiter les requêtes ; le service en garde un hachage à sens unique pendant environ deux jours après votre dernière recherche. Les résultats sont gardés 7 jours en cache par position, sans aucun lien avec vous. **Ouvrir**, pour PDB et YACPDB, ouvre simplement leur site dans un nouvel onglet.'
        ]
      },
      {
        title: 'Vos données, votre choix',
        body: [
          'Dans la section **Gestion des données** des paramètres, vous pouvez télécharger une sauvegarde de vos données locales, la restaurer quand vous voulez ou tout effacer en un clic. Les résultats des moteurs sont un cache : ils sont effacés avec vos données mais absents de la sauvegarde. Pour supprimer définitivement votre compte et toutes vos données cloud, utilisez **Supprimer le compte** dans les paramètres ou écrivez à {email} et nous le ferons pour vous.'
        ]
      }
    ]
  },
  thanks: {
    body: [
      'ChessViewer est construit avec l’open source et essaie de le soutenir en retour. Il n’existerait pas sans les projets, outils et communautés ci-dessous. Merci à tous ceux qui les créent et les font vivre.',
      'L’interface est une application {preact} écrite en {typescript}, assemblée avec {vite} et mise en forme avec {sass}. La navigation entre les pages est assurée par notre propre petit routeur, et les transitions sont écrites à la main en simple CSS. Le déplacement des pièces repose sur notre propre système de glisser-déposer, bâti sur les {pointerEvents}.',
      'Pour que les longues listes (comme l’historique FEN) défilent sans figer le navigateur, nous utilisons notre propre système fondé sur l’{intersectionObserver}. Les icônes viennent de {lucide} et les codes QR de la double authentification (2FA) sont dessinés par notre propre code. Les comptes, la connexion et la synchronisation sont confiés à {supabase}.',
      'Les pages publiques sont prérendues avec {puppeteer} et servies par {cloudflare} ; les fichiers ZIP sont assemblés dans le navigateur par notre propre code, et {docker} avec {nginx} reste disponible pour l’auto-hébergement. La recherche de positions serait impossible sans les données ouvertes de {lichess} et {chessdb}, ni les collections de problèmes de {pdb} et {yacpdb}.',
      'L’analyse existe grâce à {stockfish}, {stockfishJs}, aux auteurs de {popeye} et à {emscripten}. Les dessins des pièces viennent de la collection {lichessPieces} et de ses artistes. L’interface utilise la police {inter}, et la notation des coups la police à figurines de Lichess, faite de Noto Sans de Google et des pièces de {pgn4web}. Crédits, licences et sources sont listés dans les [notices tierces](/licenses/README.md) et l’[attribution des jeux de pièces](/piece/ATTRIBUTION.md).',
      'Un merci particulier aux contributeurs qui ont aidé à façonner le projet {repository}, dont {vektorhub}, {yu102118} et {iccccccccccccc}, dont le travail a directement amélioré le code et la communauté.',
      'Enfin, merci à tous ceux qui signalent des bugs, proposent des améliorations, écrivent du code ou utilisent simplement ChessViewer. Sa communauté rend le projet meilleur.'
    ]
  },
  changelog: {
    lead: 'Toutes les modifications notables de ChessViewer, par mois, tirées directement de [CHANGELOG.md]({changelog}). Modifications à ce jour : {count}. Il n’y a pas de numéro de version ; chaque mois complet est une publication. Parcourez tous les [commits sur GitHub]({commits}).',
    features: 'Nouveautés',
    fixes: 'Corrections',
    performance: 'Performances',
    reverts: 'Annulations',
    closes: 'ferme',
    years: 'Années du journal',
    newer: 'Plus récent',
    older: 'Plus ancien'
  }
};
