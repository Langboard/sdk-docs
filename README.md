# Langboard SDK guides

[English](https://langboard.github.io/sdk-docs/) · [한국어](https://langboard.github.io/sdk-docs/ko/)

Build a Hello World panel with a live, isolated SDK session. Run the unified app SDK alpha with a local host. Neither example needs credentials or a live board.

## Develop

Use Node.js 24 and npm. Run `npm ci`, then `npm run dev` and open the printed origin at `/sdk-docs/`. Edit [the panel](examples/hello/app.ts) to change the panel demo and its code listing together. [The unified app](examples/hello/unified.ts) runs through the packaged SDK with two local cards. The alpha package in vendor is generated from Langboard SDK revision fed5fc7 using npm pack. Its integrity is pinned in package-lock.json. TypeScript is used for build-time capability inference only.

The panel dependency comes from a [pinned public archive](https://github.com/Langboard/langboard/tree/dc8cc1d5e70cc451cc93d481ba2491fed0b59762/src/sdk/vendor) with a lockfile integrity check. See the [upstream terms](https://github.com/Langboard/langboard/blob/dc8cc1d5e70cc451cc93d481ba2491fed0b59762/LICENSE). The alpha archive is included for reproducible examples and is not published to npm.

## Check and publish

- Update the English and Korean pages together in `src/content/docs/`. Keep unreleased APIs in the design section.
- Run `npm run verify` to build Starlight, check language parity, local links, anchors and the search index.
- Install a test browser with `npx playwright install --only-shell chromium`. Run `npm run preview -- --port 4398` and then `npm test` against that preview.
- Pull requests run the checks. A successful build and browser suite on `main` publishes the same static artifact to GitHub Pages. The only deployment target is this documentation site.
