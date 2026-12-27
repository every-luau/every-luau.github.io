# every-luau.github.io

Documentation site of the org: the [libraries](https://every-luau.github.io/libraries), the
[game framework](https://every-luau.github.io/game-framework) and
[Studio Elements](https://every-luau.github.io/studio-elements). It is built with [Fumadocs](https://fumadocs.dev) and
[fumablox](https://github.com/metricrb/fumablox) from the Moonwave comments of the libraries and
of Studio Elements. The pages of the game framework are written by hand, in `content/docs/game-framework`.

The `pages` workflow clones `libraries` and `studio-elements`, generates their docs and deploys to
GitHub Pages. It runs on push, by hand,
every six hours, and whenever a library's CI sends a `library-updated` dispatch.

```bash
npm install
npm run generate -- ../libraries/src         # Studio Elements is found next to `libraries`
npm run generate -- ../libraries/src --all   # also list libraries that are not on GitHub yet
npm run dev
```
