# Contributing to @rotki/ui-library

How to set up the repository, where things live, and how commits and pull requests look. The rules for the
code itself and the checks to run before a change is done are in [AGENTS.md](./AGENTS.md), which applies to
people as much as to agents. Releases, dependency updates and CI are in [MAINTAINING.md](./MAINTAINING.md).

## Setup

Requirements:

- The Node version in `.nvmrc`; `engines` rejects other majors.
- A recent pnpm; it switches itself to the version pinned in `packageManager` (root `package.json`) on
  first use.
- Chromium for the browser tests: `pnpm exec playwright install chromium`, or a system Chromium with
  `PLAYWRIGHT_CHROMIUM_PATH=/usr/bin/chromium` in your shell profile.
- Docker for the visual suite and `lint:workflows`, and [uv](https://docs.astral.sh/uv/) for the latter.

```bash
pnpm install --frozen-lockfile
pnpm run build:prod
```

The install generates the icon data (`packages/ui-library/src/icons/`, gitignored). The build is needed once
because the example app, its typecheck and the e2e tests read the library's `dist/`.

Use pnpm for everything (`pnpm dlx` instead of `npx`) and pass arguments without `--`:
`pnpm run test:run --testNamePattern=foo`. pnpm refuses packages published less than 7 days ago
(`minimumReleaseAge`); if an install fails on a fresh release, wait or pick an older version.

## Repository layout

| Path                                    | What it is                                                                       |
| --------------------------------------- | -------------------------------------------------------------------------------- |
| `packages/ui-library/src/components/`   | Components, one folder per component or family                                   |
| `packages/ui-library/src/composables/`  | Composables, exported from `@rotki/ui-library/composables`                       |
| `packages/ui-library/src/theme/`        | `theme-css.ts` (source of truth for tokens) and the generated `theme.css`        |
| `packages/ui-library/src/custom-icons/` | rotki icons Lucide lacks, as SVG                                                 |
| `packages/ui-library/src/vite-plugin/`  | `ruiIconsPlugin`, shipped as `@rotki/ui-library/vite-plugin`                     |
| `packages/ui-library/tests/types/`      | Type tests: files that are only typechecked, never run                           |
| `packages/ui-library/scripts/`          | Build, generation and verification scripts                                       |
| `packages/ui-library/docs/`             | Storybook MDX pages (colors, tokens, typography)                                 |
| `apps/example/src/`                     | The example app; routes come from `src/pages/`, which wrap views in `src/views/` |
| `apps/example/e2e/`                     | Playwright e2e specs; `e2e/visual/` holds the screenshot suite                   |

A component folder usually holds `RuiThing.vue`, its `tv()` style factory `thing-styles.ts`, unit tests
`RuiThing.spec.ts`, stories `RuiThing.stories.ts` (stories with a `play` function run as browser tests),
and composables split out of the component with their own specs. A new public component is exported from
`packages/ui-library/src/components/index.ts` with its props type, and gets a page in the example app and an
e2e spec. `pnpm run new <directory> <ComponentName>` scaffolds the `.vue`, spec and story files.

## Storybook and its MCP server

`pnpm run storybook` serves Storybook at <http://localhost:6006> (it no longer opens a browser on its own).
Docs pages and controls come from Storybook's server-side docgen, which reads each component's props,
events and slots with `vue-component-meta`.

While the dev server runs, `@storybook/addon-mcp` serves an [MCP](https://modelcontextprotocol.io) endpoint
at <http://localhost:6006/mcp> (HTTP transport). It gives a coding agent this Storybook's component docs, links
to stories and the story test runner. Connect it once per clone; it works only while `pnpm run storybook` runs:

```bash
claude mcp add --transport http rotki-ui-storybook http://localhost:6006/mcp
```

For other agents (Codex, Gemini CLI, VS Code), `pnpm dlx mcp-add --type http --url http://localhost:6006/mcp`
writes the config for the one you pick. Opening <http://localhost:6006/mcp> in a browser lists the tools the
server offers.

| Tool                                        | Use it to                                                                                            |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `docs-list`, `docs-show`, `docs-show-story` | Find an existing `Rui*` component and read its props, events, slots and story code before writing UI |
| `stories-find-by-component`                 | Find every story that renders a component, including the ones of components that use it              |
| `stories-changed`                           | List the stories your uncommitted changes affect                                                     |
| `stories-preview`                           | Get links to stories, with args and globals such as `theme: 'dark'`, to look at the result           |
| `test-run`                                  | Run story tests and axe on given stories or on the changed ones, as `test:storybook` does            |
| `review-create`                             | Collect the changed stories into a review page for a person to go through                            |

A workflow for changing or adding a component:

1. `docs-list` and `docs-show` first, so the change reuses existing components and props instead of adding
   near-duplicates. In `docs-show`, the component's own props come first; the long tail of `on*`, `aria-*`
   and other native attributes are the ones forwarded through `$attrs` (`/* @vue-ignore */`).
2. Write or update the stories next to the component (`RuiThing.stories.ts`). Every component you add or
   change gets a story for each state it can be in, and a `play` function for behaviour.
3. `stories-changed`, then `test-run` on them while iterating. It reports component and a11y failures per
   story, much faster than the whole `test:storybook` run.
4. `stories-preview` with `globals: { theme: 'light' }` and `{ theme: 'dark' }` to look at the result in both
   themes, then open the links.
5. Finish with the checks in [AGENTS.md](./AGENTS.md#verify-before-you-finish). `test-run` covers only the
   stories it was given; it does not replace `lint`, `typecheck`, unit tests, the full `test:storybook` or e2e.

A story tagged `!manifest` stays out of the docs tools.

## Trying a build in a consumer

To test an unreleased build in rotki, rotki.com or the premium components: run `pnpm run build:prod`, then
`pnpm --filter @rotki/ui-library pack`, and give the tarball a unique name (pnpm reuses a same-named
tarball). In the consumer, point `@rotki/ui-library` at the tarball under `overrides:` in its
`pnpm-workspace.yaml` (pnpm no longer reads `pnpm.overrides` from `package.json`), or change the package's
`catalog:` entry to the tarball; both work. Restore the file and reinstall when you are done; never commit
the tarball path.

## Icons

Icons come from [Lucide](https://lucide.dev/) plus `packages/ui-library/src/custom-icons/`. The library ships
no brand logos; apps register their own.

A custom SVG uses `viewBox="0 0 24 24"` and puts everything on its primitives (`path`, `rect`, `circle`, ...).
The generator rejects a `transform`, attributes on a `<g>`, and paint on the `<svg>` other than
`fill="none"` / `stroke="currentColor"`. It drops `stroke-width`, `stroke-linecap` and `stroke-linejoin`
(set by `RuiIcon`) and turns any color into `currentColor`. Icons are outlined; give a solid shape
`fill="currentColor" stroke="none"`. The `CustomIcons` story shows each custom icon beside its Lucide
neighbour.

`pnpm --filter @rotki/ui-library generate-icons` writes `src/icons/`. Every icon name ever published is
listed in `scripts/published-icons.json`, and the generator fails if one disappears, since consumers may use
it. After a Lucide bump adds icons, `generate-icons --update` records the new names; commit that file with
the bump.

When a Lucide bump fails with "published icon name(s) are no longer generated", Lucide has usually renamed
the icon and kept the old name as a numbered alias (`Music2` for `eighth-note`), which the generator would
turn into `lu-music2`. Add the old name to `LEGACY_ALIAS_NAMES` in `scripts/generate-icons.ts` with the icon
it now points to (look the alias up in `node_modules/lucide/dist/esm/lucide.mjs`). Remove a name from
`published-icons.json` only in a breaking release.

## Texts and translations

Components show no literal text: an app translates every one through the i18n plugin it installs
(`createRuiI8nPlugin`), and one it does not translate shows its English default. The library ships only
those English defaults, never translations: the consumers own their locales. To add a text:

1. Add a key and its English default to `ruiDefaultMessages` in `packages/ui-library/src/i18n/messages.ts`,
   named `rui.<component>.<name>` in snake case and kept sorted. Write parameters as `{name}`; they are typed
   from the text, so `t('rui.file_upload.too_large')` without `{ name, size }` fails the typecheck. A
   parameter value is already formatted (`formatInteger(total)`, not `total`).
2. Read it in the component with `const { t } = useRuiI18n();` and `t('rui.<component>.<name>', params)`,
   in the template or a `computed`, so it follows a locale change.
3. When a prop can replace the text, give the prop no default and resolve it as `prop ?? t(key)` in a
   `computed` named `resolved<Prop>`. A consumer who passes the prop keeps their text over the translation,
   and an empty string still hides it.
4. Add the key to the table in `packages/ui-library/README.md`; a unit test fails when the table and
   `ruiDefaultMessages` differ.

`vue/no-bare-strings-in-template` fails a literal in a template or in a `title`, `aria-*`, `placeholder`,
`alt` or `label` attribute, and a `vue/no-restricted-syntax` selector fails text in the binding of one
(``:alt="`+${count} more`"``). Neither sees a literal built in the script, so look for those in review. Use a separate key per variant (`select_hour`, `select_minute`) instead of building a
sentence from a code value, which a translator cannot reorder.

Changing a key's English text is a visible change for apps that do not translate it; renaming or removing a
key is a breaking change for apps that do.

## Commits and pull requests

- Conventional commits, with the types `@commitlint/config-conventional` accepts: `type(scope): subject`,
  imperative, lower case, no trailing period. A breaking change gets `!` (`feat(menu)!: ...`) and a
  `BREAKING CHANGE:` footer with the migration. commitlint checks this in CI and in the `commit-msg` hook.
- The GitHub release notes are generated from the commit subjects, so make each subject say what changed
  for a consumer. Bodies and `style:` commits do not appear in the notes.
- Each commit stands alone: it builds, lints, typechecks and passes the tests. When a change needs code
  fixes first (a dependency bump, say), the fixes go in their own commit before it.
- A commit made by an AI agent ends with the `LLM-Model:` and `Harness:` trailers described in AGENTS.md.
- The pre-commit hook runs ESLint on staged files; do not skip it.
- A pull request targets `main` and is based on the latest `main`; rebase it when `main` moves, never merge
  `main` into it. Fill in the template.

## Contact

Questions go to the [rotki Discord](https://discord.rotki.com) or an issue on this repository.
