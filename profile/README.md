# Profile cards

`node profile/fetch.mjs` refreshes `data/stats.json`, `node profile/build.mjs` draws the cards in `assets/` and writes the root README. No dependencies, Node 20 or newer.

The workflow runs both every day. The default Actions token cannot see private work, so pull requests, languages and the private share only refresh when a `PROFILE_TOKEN` secret exists. Without it they keep their last saved values.

## Credits

- Big Shoulders Display and IBM Plex Sans, subset to basic Latin, SIL Open Font License 1.1
- Technology icons from [skill-icons](https://github.com/tandpfun/skill-icons), MIT
