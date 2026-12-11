# Uno x Chess

## Open the game

The live game is hosted on [GitHub Pages](https://computerkrack.github.io/Uno-x-Chess/). It is published automatically when changes are pushed to `main`; the workflow can also be started manually from the repository's Actions tab. The first time, enable Pages in **Settings → Pages** and select **GitHub Actions** as the build and deployment source.

To run it locally, open `index.html` in a modern browser. The game uses chess.js 0.10.3 from cdnjs, so an internet connection is needed to load the chess rules library. There is no build step or package installation.

Choose Variant A or Variant B from the setting at the top of the page. Variant A is the default. Tap or click **Draw a card** to begin; select a highlighted chess piece and then one of its highlighted destinations to move it. The pulled-cards stack and both plus-card holding areas are visible below the board and controls.

## Rules still to define

See [rules.md](rules.md). Wild-card color effects and Easy/Hard mode remain marked TBD; no behavior for those items has been added.
