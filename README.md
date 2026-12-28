<h1>
  <a href="https://chessvision.org"><img width="28" alt="" src="src/assets/logo/Logo.svg"></a>
  ChessViewer
</h1>

ChessViewer is a free, open-source chess diagram editor. Set up any position, orthodox or fairy, choose how the board looks, and export a sharp image for a book, an article or a problem collection.

It runs in the browser. There is nothing to install and no account is required.

**[Open ChessViewer](https://chessvision.org/)** · [User guide](https://chessvision.org/docs) · [Report a bug or request a feature](https://github.com/chessviewer-org/chess-viewer/issues)

![Standard editor in the dark and light themes, with the board, piece palette, board tools and database search](docs/assets/screenshot-home.png)

## Features

- **[Diagram export](https://chessvision.org/export)**: PNG, JPEG and SVG, 300 to 1200 DPI, board sizes from 4 to 8 cm
- **[Fairy Chess Studio](https://chessvision.org/fairy-chess)**: neutral and rotated pieces, 162 Popeye pieces, all 242 Popeye conditions, Popeye `.inp` and Olive `.olv` files
- **[LaTeX Studio](https://chessvision.org/latex)**: documents of up to 100 diagrams for `skak`, `chessboard` and `chess-problem-diagrams`
- **Computer analysis**: Stockfish for standard chess and Popeye for fairy problems, both on your own device
- **[Batch export](https://chessvision.org/advanced-fen)**: up to 10 positions in one ZIP
- **Board design**: 20 piece sets, 20 themes, hatched squares for print, arrows and highlights
- **History**: saved positions with notes, tags and search, and optional sync between devices
- **Accessibility**: full keyboard editing, screen-reader announcements, high contrast and colour-vision modes

The interface is available in English, Azerbaijani, Turkish, Russian, German, French and Arabic.

## Privacy

Editing, analysis and export happen on your device. A position is sent only when you press a database search button or sign in to sync. There are no ads and no tracking cookies; visits are counted anonymously, without storing IP addresses. Details are in [SECURITY.md](SECURITY.md), which also explains how to report a vulnerability.

## Contributing

Bug reports, ideas and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) explains how to run the project and open a pull request, and the [technical documentation](docs/README.md) covers the architecture, the references and [self-hosting](docs/guides/SELF_HOSTING.md). Chess logic lives in a separate package, [problemist](https://github.com/chessviewer-org/problemist).

## License

ChessViewer is licensed under the [GNU Affero General Public License, version 3 only](LICENSE).

&copy;&nbsp;2026&nbsp;Khatai&nbsp;Huseynzada

Engines, fonts, icons and piece artwork keep their own licenses: see the [third-party notices](public/licenses/README.md) and the [piece-set attribution](public/piece/ATTRIBUTION.md) before publishing diagrams commercially.
