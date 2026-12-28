# every-luau.github.io

Documentation site of the org: the [libraries](https://every-luau.github.io/libraries), the
[game framework](https://every-luau.github.io/game-framework),
[Studio Elements](https://every-luau.github.io/studio-elements) and the
[plugin framework](https://every-luau.github.io/plugin-framework). It is built with [Fumadocs](https://fumadocs.dev) and
[fumablox](https://github.com/metricrb/fumablox) from the Moonwave comments of the libraries,
of Studio Elements and of the plugin framework.

The handwritten pages are in the `docs` folder of each project (`libraries`, `studio-elements` and
`plugin-framework`), with the order of the sidebar in its `meta.json`. Edit them there: the ones in
`content/docs` are copies. Only the pages of the game framework are written here, in
`content/docs/game-framework`, so that a game cloned from it does not come with them.

The `pages` workflow clones the three other projects, generates their docs and deploys to GitHub Pages. It
runs on push, by hand, every six hours, and whenever the CI of a project sends a
`library-updated` dispatch.

```bash
npm install
npm run generate -- ../libraries/src         # the other projects are found next to `libraries`
npm run generate -- ../libraries/src --all   # also list libraries that are not on GitHub yet
npm run dev                                  # follows the changes in the `docs` folders
```
