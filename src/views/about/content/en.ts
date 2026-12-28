export const aboutText = {
  page: {
    title: 'About ChessViewer',
    content: 'About content',
    sections: 'About sections',
    loading: 'Loading changelog…',
    groups: { project: 'Project', help: 'Help', community: 'Community' },
    tabs: {
      about: 'About ChessViewer',
      changelog: 'Changelog',
      privacy: 'Privacy',
      faq: 'FAQ',
      contact: 'Contact',
      contribute: 'Contribute',
      donate: 'Donate',
      thanks: 'Thanks'
    }
  },
  about: {
    lead: 'Simply put, ChessViewer is a free tool that lets you build chess positions — orthodox or fairy — and turn them into high-quality images for print or screen, or into LaTeX for a book. Drag the pieces onto the board however you want, pick a style, and download. Nothing to install, no sign-up — it all runs right in your browser.',
    why: {
      title: 'Why does this exist?',
      body: [
        "Say you need a clean chess board image for a book, an article, a YouTube video, or a worksheet for your students. That's exactly what ChessViewer is for. Its main job is to turn the position you build into the sharpest, cleanest diagram possible. When you want to check a position, Stockfish analyses standard chess and Popeye solves fairy chess problems — both run inside your browser. It will not play a game against you.",
        'And it is completely free — no annoying ads, no code tracking you in the background, no "upgrade to Premium" popups.'
      ]
    },
    audience: {
      title: 'Who is it for?',
      items: [
        '**Teachers and coaches:** putting together worksheets or slides for students.',
        '**Writers and bloggers:** adding crisp, print-quality (high-DPI) images to articles or books.',
        '**YouTubers and streamers:** making custom board images for video thumbnails.',
        '**Problem composers:** setting up fairy chess problems with Popeye pieces and conditions, checking them with the solver and preparing them for print.',
        '**Developers:** turning a FEN string straight into an image without any hassle.'
      ]
    },
    features: {
      title: 'What can you do with it?',
      items: [
        "**Simple controls.** Just grab a piece and drop it where you want on the board. Flip the board, hide or show coordinates — it all works the way you'd expect.",
        '**FEN support.** Got a FEN string handy? Paste it in and watch the board update instantly. If something is off, ChessViewer flags it before you export.',
        '**Real quality.** [Export a diagram](/export) as PNG, JPEG, or SVG. You can push the quality up to 1200 DPI — print-shop level.',
        '**Batch export.** Need several positions for a worksheet or an article? Paste up to 10 FEN strings into [batch export](/advanced-fen) and download every image in a single ZIP.',
        '**Fairy chess.** Neutral and rotated pieces, 162 named Popeye walks, every Popeye condition and option, Popeye file import and export, and Popeye 4.103 to solve the problem.',
        '**LaTeX Studio.** Turn up to 100 positions into LaTeX for books and bulletins, with credits, stipulations and solutions.',
        '**Computer analysis.** Stockfish 18 or 19 for standard positions, with candidate lines and a move tree; all computation stays on your device.',
        "**Your look, your call.** Change the board colors and piece style to match whatever you're working on.",
        '**Auto-save.** Nothing you are working on gets lost — positions are saved to your history on this device. Search, tag and favourite them, and pick up where you left off any time.',
        '**Database lookup.** Wondering if a position has ever been played before? Check a standard position against Lichess and ChessDB in one click, or jump straight to a pre-filled search on PDB and YACPDB (both require you to be logged in on their own site).'
      ]
    },
    account: {
      title: 'Do I have to sign up?',
      body: [
        "Not at all. Open the site and start working — everything stays in your browser. If you do create an account, you get one extra perk: your positions and settings sync across your devices, phone and computer alike. Your data is protected by row-level security in the database — only your account can read your rows, nobody else's. You can also turn on two-factor authentication for extra peace of mind."
      ]
    },
    idea: {
      title: 'The idea behind it',
      body: [
        'ChessViewer started as something built just for one person — a fast way to put together a decent chess diagram without wrestling with image editors or paying for software that does too much. Turns out other people needed the same thing, so it was made open source and put out there for everyone.',
        "There is no company or investor behind it. Your data isn't sold to anyone, there are no tracking cookies, and nothing here is paid. The code is all on GitHub — read it, run it locally, or send in a contribution whenever you want."
      ]
    },
    glance: {
      title: 'At a glance',
      license: 'License',
      source: 'Source code',
      account: 'Account & sync',
      accountValue: 'Optional — your data, your browser'
    }
  },
  contact: {
    lead: 'When you want to tell us something about the project, picking the right channel makes life easier for both of us. Short version: use GitHub for anything technical that other people could benefit from reading, and email for things that are just about you personally.',
    bug: {
      title: 'Found a bug or have a new idea?',
      body: [
        "Something not working, or a nice idea popped into your head like \"it'd be great if it also did X\"? The best place for that is opening a GitHub issue. If you're reporting a bug, please write down which browser you're using and walk through how the bug happened. The more detail you give us, the faster we can fix it."
      ],
      action: 'Open a GitHub issue'
    },
    question: {
      title: 'Got a question or want to discuss something?',
      body: [
        'For general questions and thoughts that aren\'t really bugs — things like "how do I do this?" or "what if we added a feature like that?" — GitHub Discussions is the better fit. Think of it as an open forum: the question you ask and the answer you get will help someone else running into the same thing later.'
      ],
      action: 'Start a discussion'
    },
    email: {
      title: 'For personal matters (email)',
      body: [
        'If something only concerns you — an account issue, a deletion request, or anything personal you would rather not post publicly — you can email us directly. We try to read and reply as quickly as we can.'
      ]
    },
    security: {
      title: 'Found a serious security issue?',
      body: [
        'If you have found a serious security vulnerability, please do not post it publicly anywhere, GitHub included. We need to fix the problem before anyone can take advantage of it. Send security reports straight to our email — we take these very seriously and will act on them as fast as possible.'
      ],
      action: 'Report privately by email'
    }
  },
  contribute: {
    lead: 'ChessViewer is fully open source and develops out in the open. The code lives on GitHub — anyone can read it, run it on their own machine, and make it better. If you have ever wanted to contribute to a real, working project that people actually use, this is a great place to start.',
    tech: {
      title: 'The tech (source code)',
      body: [
        "The project's architecture is simple and modern: it is built with Preact and TypeScript, bundled with Vite, and styled with Sass. Backend work like auth and sync is handled by Supabase. The codebase is documented clearly enough that finding your way around should not take long.",
        'You can clone it and run it locally with a single command. None of the core features, like the chess board itself, need any hidden API key. Supabase keys are only needed for auth and cloud features — and even those are optional anyway.'
      ],
      source: 'View source on GitHub',
      docs: 'Read the docs'
    },
    license: {
      title: 'License',
      body: [
        'ChessViewer application code is licensed under the **{license}**. In short, you are free to use, study, modify, and share it — but if you run a modified version, you must make your source available under the same license.',
        'Bundled engines, fonts, icons and chess piece artwork have separate terms. See the [third-party licenses](/licenses/README.md).'
      ],
      action: 'Read the license'
    },
    help: {
      title: 'Ways to help',
      code: '**Write code.** Browse the open issues, pick something that interests you, and open a pull request. The contributing guide covers how to set up the project locally and the conventions the codebase follows. First contributions are welcome — there are issues labeled accordingly.',
      bugs: '**Report bugs.** A clear, reproducible bug report is genuinely one of the most useful things you can do. Include your browser, what you were doing, and what happened versus what you expected. Screenshots help.',
      docs: '**Improve the docs.** If something in the documentation is unclear, missing, or just wrong — fix it. Small improvements add up and help everyone who comes after you.',
      share:
        '**Tell people about it.** If ChessViewer has saved you time, mention it. Share it with a coach, a chess blogger, a teacher who makes worksheets. Word of mouth is how small open-source tools grow.',
      guide: 'Contributing guide',
      issues: 'Browse open issues'
    }
  },
  donate: {
    lead: 'First, the important part: ChessViewer is completely free and will always stay that way. No ads on the site, no "Premium" subscription, no hidden feature locked behind a paywall. If this tool has saved you time and you would like to support the project, we would genuinely appreciate it. But it is never required or expected.',
    why: {
      title: 'Why do we take donations?',
      body: [
        "To be upfront, right now we are only paying the domain cost out of pocket, and running everything else on free tiers. But as the project grows and more people use it, our database's free tier is bound to fill up eventually and we will have to move to a paid plan. Any small donation you make helps cover both our current domain cost and those database and server costs that are coming down the road."
      ]
    },
    crypto: {
      title: 'Donate with crypto',
      body: [
        'Choose the matching network and check the address before sending.'
      ],
      copy: 'Copy {wallet} wallet address',
      copyLabel: 'Copy {wallet} wallet address to clipboard',
      copied: '{wallet} wallet address copied',
      failed: 'Could not copy address'
    },
    other: {
      title: 'Other ways to support, for free',
      body: [
        'Money is not the only way to help. Contributing code, writing good bug reports, improving the documentation, and simply telling other chess players about the tool all make a real difference.'
      ],
      code: 'Contribute on GitHub.',
      share: 'Share ChessViewer with people who make chess diagrams.',
      action: 'View the project on GitHub'
    }
  },
  faq: {
    title: 'Frequently Asked Questions',
    lead: 'Answers to the most common questions about ChessViewer. If your question is not here, ask in [GitHub issues]({issues}) or email {email}.',
    items: [
      {
        q: 'What does ChessViewer actually do?',
        a: 'Build a chess position, style it, and export it for print or screen. You can also analyse standard positions with Stockfish or solve fairy chess compositions with Popeye, directly in your browser.'
      },
      {
        q: 'Do I need to sign up to use it?',
        a: 'Not at all. Every feature works perfectly without an account. The positions you build, your search history, and your style settings are saved right on your own device (in your browser). You only need an account if you want that same data to follow you across devices — say, both your computer and your phone.'
      },
      {
        q: 'Is it really completely free?',
        a: 'Yes, all the way through. No "trial version", no "Premium feature", no ads cluttering the screen. Every single feature is completely free for everyone. ChessViewer is open source and all the code is on GitHub.'
      },
      {
        q: 'What formats and sizes can I download images in?',
        a: 'PNG, JPEG, and SVG. For PNG and JPEG you can even set the physical size in centimeters and push the quality up to 1200 DPI, print-shop level. That way your diagram looks sharp as glass whether it’s on screen or printed on paper. You can also copy it straight to the clipboard instead of downloading.'
      },
      {
        q: 'How do I add a position to the board?',
        a: 'Two easy ways: either grab pieces from the palette and drag them onto the board, or paste a FEN string you already have into the box on screen. ChessViewer checks it as you paste and shows the position as soon as it is valid; if something is wrong, it tells you what.'
      },
      {
        q: 'Can I download several different positions at once (bulk export)?',
        a: 'Yes! Head to the Advanced page for that. Paste in up to 10 FEN strings, pick a style, and you get every image back in a single ZIP file. You can also send the whole batch to LaTeX Studio for a book or a course.'
      },
      {
        q: 'Can I use the images I make for commercial work?',
        a: 'ChessViewer and all its features are free to use. The position and annotations you create are yours; exported images also contain piece artwork with its own terms. CC BY 4.0 permits commercial use with attribution. CC BY-NC-SA 4.0 permits noncommercial use, but commercial use needs separate permission. Check the [piece-set licenses](/piece/ATTRIBUTION.md) before publishing.'
      },
      {
        q: 'Why does the site slow down on very large images?',
        a: "A 1200 DPI image is a heavy computation that demands a lot from your computer's memory (RAM) and processor. The export pauses between steps so the page stays responsive, and you can pause or cancel it, but large images still take a moment. If your browser is struggling, try dropping the quality or the board size a notch."
      },
      {
        q: 'Which browsers does it support?',
        a: 'Current versions of Chrome, Edge, Firefox and Safari are supported. Safari and phones limit how large an image canvas can be, so very large exports are scaled down to fit there; for heavy print jobs, desktop Chrome, Edge or Firefox gives you the most headroom.'
      },
      {
        q: 'Can I install ChessViewer as an app on my computer or phone?',
        a: 'Use your browser’s “Add to home screen” or “Install page as app” option when available. An internet connection is required to load the site; diagrams are edited locally in your browser.'
      },
      {
        q: 'What is a FEN string?',
        a: 'FEN (Forsyth-Edwards Notation) is the standard format that packs any chess position into a single short line of text that computers and programs can understand. It records where every piece sits, whose turn it is, and a few other small details. A position looks something like this: `rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1`. Every chess site and database out there supports the FEN format.'
      }
    ]
  },
  privacy: {
    lead: 'ChessViewer is built on a simple, transparent idea: your personal information and what you do here is absolutely none of our business. Everything happens right in your browser. There are no ads, no tracking cookies and no advertising pixels on the site. Without an account, the positions you build stay on your device — the only exception is a database search you start yourself.',
    cards: [
      {
        title: 'What stays on your device (local)?',
        body: [
          "The positions you build, your move trees, favorites, board colors and style settings are stored in your browser's local storage. Your FEN history and saved engine results are stored in your browser's IndexedDB. Editing, exporting and computer analysis all run on your own device; no image, position or result is sent to an outside server to be rendered or analysed.",
          'In short, as long as you do not create an account or press a database search button, your positions, settings and results never leave your browser. The only thing we receive is the anonymous visit count described below.'
        ]
      },
      {
        title: 'No tracking cookies, no ads',
        body: [
          'There are no advertising cookies and no tracking pixels running in the background. The only kind of storage ChessViewer uses in your browser is functional — it just remembers your history so you do not start from zero every time you come back.',
          'To know whether people actually use the site, we count visits with Cloudflare Web Analytics. It sets no cookies, does not use your browser storage and does not fingerprint you. It only shows us totals, such as how many visits a page had and which countries they came from. It never sees the positions you build or what you export: shared links keep the position after the # in the address, which your browser never sends to any server.',
          'We also keep our own anonymous daily count. When the site opens, your browser sends one empty request. Our server turns your network address into a one-way code with a random key that changes every day, only to avoid counting you twice. The counter never stores the address itself. Shortly after midnight UTC the codes and that day’s key are deleted, and only three values remain: the date, the number of visitors and the number of visits. Nobody can be recognised from one day to the next.'
        ]
      },
      {
        title: 'Optional accounts and cloud sync',
        body: [
          'To say it again: you do not need an account to use the project. Creating one only makes sense if you want your settings and history to sync across devices — say, from your phone to your computer. That is the one and only reason accounts exist.',
          'When you sign in, your data syncs to the cloud through Supabase. Every table is protected by row-level security, so other users cannot read or change your data. Like any hosted service, the database itself is run by Supabase and administered by the project.',
          'Remember, the copy in your browser is always the primary one. The cloud is just a convenience layered on top. If your connection drops while the page is open, your local data stays intact and syncs again later.'
        ]
      },
      {
        title: 'How is your account protected?',
        body: [
          'Sign-in and data storage run directly through Supabase. You can turn on Two-Factor Authentication (2FA) on your account for extra protection — we strongly recommend it.'
        ]
      },
      {
        title: 'External database searches',
        body: [
          "If you press **Search** under the board, the FEN of that standard position is sent to ChessViewer's search service, which asks Lichess and ChessDB on your behalf. Your history and account details are never included, and fairy positions are never sent. The site never searches on its own in the background.",
          "To keep bots out, a search may first ask for a Cloudflare Turnstile check. The service stores your IP address only as a one-way hash, together with your browser's user agent, to remember that check for 24 hours and to limit the number of requests; unused entries are deleted after 180 days. Searching also saves a random ID in your browser, used only to limit requests; the service keeps a one-way hash of it for about two days after your last search. Search results are cached for 7 days by board position, without any link to you. **Open** on PDB and YACPDB simply opens their site in a new tab."
        ]
      },
      {
        title: 'Your data, your call',
        body: [
          'You can download a backup of your local data from the **Data Management** section in Settings, restore it whenever you want, or wipe it completely with one click. Saved engine results are a cache: they are cleared with your data but not included in the backup. To delete your account and all your cloud data for good, use **Delete Account** in Settings, or email us at {email} and we will remove it for you.'
        ]
      }
    ]
  },
  thanks: {
    body: [
      'ChessViewer is built with open source, and it tries to support open source in return. None of it would exist without the projects, tools, and communities below — thank you to everyone who builds and maintains them.',
      "The interface is a {preact} app written in {typescript}, built with {vite}, and styled with {sass}. Navigation between pages runs on our own small router, and the page transitions are hand-written in plain CSS. The board's interactivity — grabbing a piece and dropping it wherever you want — runs on our own custom drag-and-drop system built on the {pointerEvents}.",
      'For long lists (like your FEN history) to scroll smoothly without freezing the browser, we use our own custom system built on {intersectionObserver}, and the icons around the site come from {lucide}. The QR codes for Two-Factor Authentication (2FA) are drawn by our own encoder. All account handling, auth, and cloud sync are entrusted to {supabase}.',
      'Public pages are prerendered with {puppeteer} and served by {cloudflare}, and {docker} with {nginx} remains for self-hosting. ZIP downloads are packed in your browser by our own code. The position-database search would not be possible without the open chess data published by {lichess} and {chessdb}, together with the problem collections at {pdb} and {yacpdb}.',
      "Computer analysis is possible thanks to {stockfish}, {stockfishJs}, the {popeye} authors, and {emscripten}. The board art comes from the {lichessPieces} piece collection and its individual artists. The interface uses the {inter} font, and move notation uses the Lichess figurine font built from Google's Noto Sans and the {pgn4web} chess pieces. Their credits, licenses and source links are listed in the [third-party notices](/licenses/README.md) and [piece-set attribution](/piece/ATTRIBUTION.md).",
      'A special thanks goes to the open-source contributors who have helped shape the project at {repository}, including {vektorhub}, {yu102118}, and {iccccccccccccc}, whose efforts have directly improved the codebase and the community.',
      'Finally, thank you to everyone who reports bugs, suggests improvements, contributes code, and simply uses ChessViewer. The project is better because of the community around it.'
    ]
  },
  changelog: {
    lead: 'Every notable change to ChessViewer, grouped by month, taken directly from [CHANGELOG.md]({changelog}) — {count} changes so far. There are no version tags; every complete month is a rolling release. Browse every [commit on GitHub]({commits}).',
    features: 'Features',
    fixes: 'Bug fixes',
    performance: 'Performance',
    reverts: 'Reverts',
    closes: 'closes',
    years: 'Changelog years',
    newer: 'Newer',
    older: 'Older'
  }
} as const;
