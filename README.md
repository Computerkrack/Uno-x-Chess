# Uno x Chess

## Open the game

The live game is hosted on [GitHub Pages](https://computerkrack.github.io/Uno-x-Chess/). It is published automatically when changes are pushed to `main`; the workflow can also be started manually from the repository's Actions tab. The first time, enable Pages in **Settings → Pages** and select **GitHub Actions** as the build and deployment source.

To run it locally, open `index.html` in a modern browser. The game uses chess.js 0.10.3 from cdnjs, so an internet connection is needed to load the chess rules library. There is no build step or package installation.

Open **Settings** to choose the plus-card variant and board theme, or enable interface rotation for players sitting opposite each other. These preferences are saved in the browser. Tap or click **Draw a card** to begin; select a highlighted chess piece and then one of its highlighted destinations to move it. Available +2 and +4 upgrades are highlighted in the plus-card stashes beside the board.

## Rules still to define

See [rules.md](rules.md). Wild-card color effects and Easy/Hard mode remain marked TBD; no behavior for those items has been added.
