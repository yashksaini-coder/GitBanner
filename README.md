# GitBanner

[![GitHub release](https://img.shields.io/github/v/release/yashksaini-coder/GitBanner?logo=github&label=release)](https://github.com/yashksaini-coder/GitBanner/releases)
[![Marketplace](https://img.shields.io/badge/Marketplace-GitBanner%20Profile%20Card-purple?logo=github)](https://github.com/marketplace/actions/gitbanner-profile-card)

A GitHub Action that renders an open-source contribution banner (SVG + PNG) for
your profile README. It measures what you shipped **in other people's
repositories** (merged PRs, reviews given, projects contributed to, issues
resolved) rather than stars on your own work.

![Preview](./out/gitbanner.png)

## Quick start

1. Create your profile repo, `<username>/<username>`.
2. Create a [Personal Access Token](https://github.com/settings/tokens) with
   `read:user` (plus `repo` if you set `include-private: true`). Save it as the
   repository secret `GITBANNER_PAT`.
3. Add `.github/workflows/gitbanner.yml`:

   ```yaml
   name: Refresh GitBanner
   on:
     schedule:
       - cron: '47 2 * * *' # off-peak minute; GitHub delays crons at popular times
     workflow_dispatch:
   jobs:
     refresh:
       runs-on: ubuntu-latest
       permissions:
         contents: write
       steps:
         - uses: actions/checkout@v4
         - uses: yashksaini-coder/GitBanner@v1.3.0
           with:
             github-token: ${{ secrets.GITBANNER_PAT }}
   ```

4. Embed it in your profile README:

   ```markdown
   ![GitBanner](./gitbanner.svg)
   ```

The action only commits when your numbers change, so quiet days cost nothing.

**Versions:** `@v1.3.0` pins a release, `@v1` tracks the latest v1 release, and
`@<full-sha>` is fully immutable (SHAs are on the
[releases page](https://github.com/yashksaini-coder/GitBanner/releases)).

## Inputs

| Input | Default | Description |
|---|---|---|
| `github-token` | _(required)_ | PAT with `read:user` (and `repo` if `include-private` is true). |
| `username` | repo owner | GitHub login to render. |
| `theme` | `dark` | Only `dark` ships today. |
| `format` | `both` | `svg`, `png`, or `both`. |
| `output-path` | `gitbanner` | Output path without extension. |
| `include-private` | `false` | Include private repo stats. Needs `repo` scope. |
| `exclude` | _(empty)_ | Comma-separated repos (`name` or `owner/name`) to leave out of per-repo stats. Your profile repo is always excluded. |
| `tiles` | _(all)_ | Comma-separated tiles to render, in order. See [Tiles](#tiles). |
| `min-merged-prs` | `2` | Merged PRs a repo needs to count as a project. See [Drive-by filter](#drive-by-filter). |
| `ignore-languages` | _(empty)_ | Comma-separated languages to hide from language tiles (case-insensitive). Markup, data and prose languages are already excluded. |
| `since` / `until` | _(empty)_ | Scope the card to a date range (`YYYY-MM-DD`, UTC, inclusive, max one year). See [Date ranges](#date-ranges). |
| `commit` | `true` | Commit and push the card if it changed. |
| `commit-message` | `chore: refresh GitBanner stats` | Commit message for that commit. |

**Output:** `card-path`, the path of the primary generated card.

## Tiles

Nine tiles render by default: six chart cards and a row of three mini tiles.
`tiles` picks which ones render and in what order, and it also decides which
API queries run, so dropping a tile skips the queries only it needed. An
unknown tile name is an error, so a typo can't silently drop a tile.

| Tile | Shows | Queries |
|---|---|---|
| `commit-pulse` | Your commits per week over the last 52 weeks, across your most recently pushed repos | repo pagination + up to 12 REST stats calls |
| `activity` | External merges per month, trailing 12 months | merged PR pages |
| `ships-in` | Radar of your top 8 programming languages by project count | merged PR pages |
| `reviews` | Code reviews you gave on other people's repos | one contributions request |
| `projects` | Distinct external projects you've landed work in | merged PR pages |
| `issues` | Issues you filed in others' public repos that were closed as completed, per year | one issue-search request |
| `biggest-project` | Your top 3 external projects this year by merges (falls back to all time) | merged PR pages |
| `merge-rate` | Share of your PRs that merged | merged PR pages |
| `own-stars` | Stars on your own repos, with your top 3 | repo pagination |

```yaml
# External contributions only: skips repo pagination entirely.
- uses: yashksaini-coder/GitBanner@v1.3.0
  with:
    github-token: ${{ secrets.GITBANNER_PAT }}
    tiles: activity,reviews
```

## Date ranges

`since` / `until` turn the all-time card into a weekly or monthly one:

```yaml
- uses: yashksaini-coder/GitBanner@v1.3.0
  with:
    github-token: ${{ secrets.GITBANNER_PAT }}
    since: 2026-07-01
    until: 2026-07-31
    output-path: out/gitbanner-july
```

GitHub caps contribution windows at one year, so a longer range is rejected
rather than truncated. On a windowed card the **merge rate is approximate**: it
compares PRs merged in the window with PRs opened in it.

## Drive-by filter

A single PR into a huge repo isn't a credential, but it dominates any "combined
reach" figure. On the author's account, three repos with one merged PR each
made up **86%** of a 162,316★ reach number.

`min-merged-prs` (default `2`) guards `projects`, `biggest-project` and
`ships-in`:

| `min-merged-prs` | Projects | Combined reach | Biggest project |
|---|---|---|---|
| `1` | 93 | 162,316★ | `daytona` (1 PR) |
| `2` _(default)_ | 46 | 15,309★ | `opensre` (10,232★, 17 PRs) |

Merged-PR counts are not filtered; every merged PR is real work. If no repo
clears the threshold, the filter falls back to counting every repo, so the
banner never shows "0 projects" next to a non-zero merge count.

## Troubleshooting

**`<Org> forbids access via a personal access token (classic)`** (or a SAML
error). An org you contributed to blocks your token. GitBanner logs a warning,
skips that org's repos, and renders the rest. To include them, use a
fine-grained PAT or authorise the token for that org's SSO.

**`Resource not accessible by integration`.** You passed `GITHUB_TOKEN`
instead of a PAT. The built-in token can't read cross-repo stats.

**`own-stars` shows `0★`.** A fine-grained PAT scoped to just the profile repo
can't list your repos. Grant it all your repositories, or drop `own-stars`.

**`projects` looks low.** That's the [drive-by filter](#drive-by-filter). Set
`min-merged-prs: 1`, or run `npm run inspect` to see the full list.

**Merged PRs look low.** Only merged PRs into repos you don't own count.
`npm run inspect` shows your own work alongside for comparison.

**PNG fails on macOS/Windows runners.** The bundled renderer ships Linux x64
binaries only. Use `ubuntu-latest`, or `format: svg` on other platforms.

## Security

- Treat the PAT like any long-lived credential: store it only as a secret and
  rotate it.
- Scopes: `read:user` (classic) or *Account → Profile: read* (fine-grained);
  add `repo` / repository access only for `include-private`.
- The action pushes to your profile repo by default. Set `commit: false` to
  commit yourself.

## Notes on the numbers

- Merged-PR pagination stops at 2,000 PRs; past that, counts are a floor.
- `repositoriesContributedTo` isn't used: it has an undocumented recency window
  and ignores its own `orderBy`.
- Reviews carry no privacy flag, so `include-private` can't affect them.
- Fonts (Silkscreen + VT323) are embedded in every SVG and PNG, so the card
  renders identically everywhere. `★` isn't in either face, so text spells out
  "stars".

## Local development

See [CONTRIBUTING.md](./CONTRIBUTING.md) for setup and the PR process. Both CLIs
read `GH_PAT` from `.env` (see `.env.example`) unless you pass `--token`.

```bash
# Render a card (same code path as the action)
npm run dev -- --user <login> --include-private
npm run dev -- --fixture tests/fixtures/raw.json --output out/preview   # offline
npm run dev -- --user <login> --format svg

# Print every stat without rendering: use when a number looks wrong
npm run inspect -- --user <login> --include-private
npm run inspect -- --user <login> --tiles activity,reviews --top 50
npm run --silent inspect -- --user <login> --json | jq .stats
```

Run either with `--help` for all flags.

| Script | Purpose |
|---|---|
| `npm test` | Vitest suite |
| `npm run typecheck` | TypeScript, no emit |
| `npm run build` | Bundle `src/` into `dist/index.js` (commit the result: the action runs `dist/` directly, and CI fails if it's out of sync) |
| `npm run build:fonts` | Regenerate the embedded font subsets |

## License

[MIT](./LICENSE)
