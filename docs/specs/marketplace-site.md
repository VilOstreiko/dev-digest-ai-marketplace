# Marketplace site

Status: implemented.

A static catalog of this marketplace on GitHub Pages. People search everything in `plugins/` by keyword, see the matches as cards, check what a plugin runs on their machine and copy the install command.

- The site shows only the plugins that are in this repository. With none, it shows an empty catalog.
- GitHub Pages serves static files only, so there is no backend. All data is generated in CI, and search runs in the browser.
- The interface and the search are in English.

## Scope

| In | Out |
| :- | :- |
| Search, filters, cards, plugin and artifact pages, ⌘K palette | Search in other languages, semantic search |
| "What it runs" on every plugin page | A "safe" or "unsafe" rating |
| Bundle builder, What's new, Get started, catalog counts | Install counts, ratings, comments, AI chat |
| `catalog.json`, `llms.txt`, Atom feed | Token cost, a check for outdated plugins, analytics |
| Dark and light themes, mobile layout | Accent color options |
| A new validator rule and the docs for it | |

## Architecture

```
push to master → scripts/build-catalog.mjs → site/public → vite build → GitHub Pages
                 (plugins/ + git history)
```

| Part | Decision |
| :- | :- |
| Generator | `scripts/build-catalog.mjs`, Node.js 22, with `yaml` as its only dependency. Takes `--root` and `--out` |
| Shared code | Move `git`, `readJson` and the frontmatter parsing from `scripts/validate.mjs` to `scripts/lib/marketplace.mjs`. The validator and the generator both use it |
| Site | `site/`: React, Vite, TypeScript, React Router, MiniSearch, `stemmer`, react-markdown, Mermaid. It has its own `package.json` and lock file, so the root `npm ci` stays small |
| Styles | CSS Modules, with the design tokens in `tokens.css` |
| Fonts | IBM Plex Sans and IBM Plex Mono from `@fontsource`, served by the site |
| URL | `https://vilostreiko.github.io/dev-digest-ai-marketplace/`, so Vite `base` is `/dev-digest-ai-marketplace/` |
| Direct links | After the build, a script writes an `index.html` with its own `<title>` and description for every known route. `404.html` handles the rest |
| Fixtures | `site/fixtures/`, used only by tests and `npm run dev:fixtures`. `dev` and `build` always read the repository root |

### Generated files

| File | Content |
| :- | :- |
| `catalog.json` | `schemaVersion`, commit, marketplace, counts, plugins, and artifacts without their full text |
| `data/search-docs.json` | Text to search. The browser builds the index from it |
| `data/releases.json` | Version history |
| `content/<plugin>/…md` | READMEs, skills, agents and commands |
| `feed.xml` | Atom feed of releases |
| `llms.txt` | What the marketplace is, how to install from it, and every artifact with a link to its Markdown |

All of them are generated into `site/public/` and ignored by git. `catalog.json`, `feed.xml` and `llms.txt` are served from the site root.

## Data

There are six artifact types: `plugin`, `skill`, `agent`, `command`, `hook` and `mcp`.

Each artifact has `id`, `type`, `name`, `displayName`, `description`, `plugin`, `version`, `updated`, `author`, `keywords`, `invocation`, `tools`, `path`, `sourceUrl` and `contentUrl`. Artifacts inside a plugin also have `slug`, their name in the URL, and hooks and MCP servers have `config`. Fields that don't apply are left out.

| Field | Source |
| :- | :- |
| Plugin label | `displayName` in the marketplace entry, then in `plugin.json`, then `name` |
| Description, author, keywords, license | `plugin.json`. Artifacts inherit the author and keywords of their plugin |
| Version | `version` in `plugin.json` |
| Updated | Date of the commit that last changed `version` |
| Compatibility | `engines["claude-code"]`. Without it, show no badge |
| Dependencies | `dependencies`, each a string or `{ name, version }`. Plugins from this marketplace become links |
| Invocation | `/plugin:name` for skills and commands, `@agent-plugin:name` for agents. Subfolders are part of the name |
| Tools | `allowed-tools` for skills and commands, `tools` for agents |
| Hook | One artifact per event and matcher, named like `PostToolUse · Write\|Edit`. Its URL name is a slug of both, with a number added on a collision |
| MCP server | Its key in `.mcp.json` |

GitHub links point to the `master` branch of `VilOstreiko/dev-digest-ai-marketplace`.

### Generator rules

- Invalid JSON, invalid frontmatter or a duplicate `id` fails the build and names the file.
- A symlink may point inside the repository. One that points outside fails the build.
- A plugin with an external `source` gets a card from its marketplace entry only, with the note "Contents are hosted elsewhere and not listed here".
- LSP servers, monitors, mods, output styles, themes and workflows have no cards. They are listed on the plugin page, and their names are searchable as part of the plugin.
- A marketplace without plugins builds successfully.

### Releases

A release is a commit on `master` (`git log --first-parent`) that changed `version` in a `plugin.json`. Its date always comes from git.

Its text is the `## <version>` section of the plugin's `CHANGELOG.md`, in the [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format. Without that section, it is the titles of the commits that touched the plugin since the previous release. `CHANGELOG.md` is optional. The first release of a plugin is marked "New".

## Install command

"Copy install" copies one command that also adds the marketplace:

```
/plugin install <plugin> --marketplace https://github.com/VilOstreiko/dev-digest-ai-marketplace.git
```

- Every command and setting uses the full HTTPS address. With `owner/repo`, Claude Code looks up release tags over SSH and warns people who have no SSH key for GitHub.
- It needs Claude Code 2.1.275 or later. Say so next to the command on plugin and artifact pages.
- Show `>` before Claude Code commands and `$` before shell commands. Never copy the prompt sign.
- After copying, the button reads "Copied ✓" for 2 seconds and a toast appears.

## Screens

| Route | Screen |
| :- | :- |
| `/` | Home |
| `/search?q=&type=&keyword=&author=&sort=` | Search |
| `/plugins/:plugin` | Plugin |
| `/plugins/:plugin/:type/:name` | Skill, agent, command, hook or MCP server |
| `/whats-new` | What's new |
| `/get-started` | Get started |
| `/bundle?plugins=a,b` | Bundle |

Every screen has a sticky header with the logo and name, a search field, the ⌘K button, the theme switch, "Bundle (n)" and a GitHub link. A footer links to Get started, What's new, `CONTRIBUTING.md`, Security and GitHub.

### Home

1. The title "Find the right artifact and install it with one copy-paste", a large search field with the placeholder "Describe what you need, e.g. skill for React refactoring", and up to 7 of the most used keywords.
2. Five tiles with counts: plugins, skills, agents, commands, MCP servers. Each opens Search with that type selected.
3. "What's new" with the 4 latest releases and a link to all of them.
4. "Browse by type" with all six types and their counts.

With an empty catalog, "The catalog is empty" replaces parts 2–4, with a "Get started" button and a link to `CONTRIBUTING.md`.

### Search

Typing in the header or on Home opens `/search` right away. The query, filters and sorting live in the URL.

- **Filters:** type and keywords (several, any may match), and author (one). Different filters must all match. "Reset" clears them.
- **Sorting:** relevance, name or recently updated. Without a query, relevance lists plugins first, then everything by name.
- **Card:** type, version, name, description in two lines, the matching fragment, up to 3 keywords, plugin and author, and the "Copy install", "Add to bundle" and "Open" buttons. A "Runs code" badge appears if the plugin has anything under [Runs on your machine](#what-it-runs) that starts by itself: hooks, local servers, monitors or mods.
- **No results:** a suggestion to change the query or reset the filters. If the query is in Cyrillic, also say "Search works in English".

How matching works:

1. Fields count in this order: name, keywords, description, plugin name, full text. The full text of a skill includes the other `.md` files in its folder.
2. Words are lowercased and stemmed. The start of a word is enough, and longer words tolerate one or two typos.
3. Filler words are dropped, so "I need a skill for code review" searches for "code review". A type word such as "skill" ranks that type higher but doesn't hide the others. If nothing is left, the original query is used.
4. Artifacts that match every word come first. If there are none, partial matches are shown under the heading "Partial matches".

### Command palette

⌘K or Ctrl+K opens it. It shows up to 8 results from the same search, without filters. The arrow keys select, Enter opens and Esc closes. Focus stays inside while it is open and then returns to where it was.

### Plugin

In this order: name, version, compatibility, description, author and date; install command with "Copy install", "Add to bundle" and "View on GitHub"; What it runs; Contents grouped by type; Dependencies; README; Changelog.

#### What it runs

| Group | Content |
| :- | :- |
| Runs on your machine | Hooks with their event, matcher and command, including hooks in skill frontmatter. Local MCP and LSP servers, monitors, mods, `` !`command` `` blocks in skills and commands, and the files in `scripts/` |
| Connects to | URLs of remote MCP servers and HTTP hooks, and `network.hosts` from `plugin.json` |
| Pre-approved tools | `allowed-tools` of skills and commands |
| Agent tools | `tools` and `disallowedTools` of agents |

- Show every command in full, with a link to its file.
- If a plugin has nothing in the first group, say "No hooks, servers or scripts found". Never say "Safe".
- Add a reminder that this is an automatic overview and the code is still worth reading, with a link to [Security](../SECURITY.md).

### Skill, agent, command, hook and MCP server

Breadcrumbs, type, name, invocation, description, tools, the install command with "Installs the whole *X* plugin", and the documentation. A hook or an MCP server shows its configuration instead of documentation.

Markdown is rendered in full. Relative links and images point to GitHub. Raw HTML isn't rendered.

A `mermaid` code block is drawn as a diagram in the colors of the current theme, with its source below. Mermaid is a separate download that starts only when a page has a diagram. If the diagram has an error or Mermaid doesn't load, the source stays visible.

### What's new

All releases, newest first: version, date, plugin and text. "Subscribe" links to `feed.xml`.

### Get started

1. **Install a plugin.** The one-command install, which also adds the marketplace.
2. **Or browse first.** `/plugin marketplace add https://github.com/VilOstreiko/dev-digest-ai-marketplace.git`, then pick a plugin in `/plugin`.
3. **Keep it updated.** `claude plugin update <plugin>@dev-digest-ai-marketplace`, then `/reload-plugins`. Or turn on auto-update in `/plugin` → **Marketplaces**.

Below the steps, explain that `marketplace update` run in the shell refreshes only the list of plugins, not the installed ones, and how to add the marketplace on claude.ai and in Cowork. The commands use the first plugin in the catalog, or `<plugin>` while it is empty.

### Bundle

People collect plugins with "Add to bundle", then copy the setup for all of them. The selection is kept in `localStorage`. "Copy link" shares it as `/bundle?plugins=a,b`.

A shared link shows its own selection and replaces the visitor's only after "Use this bundle". Unknown plugins are skipped with a warning.

| Tab | Content |
| :- | :- |
| In a session | `/plugin marketplace add …` once, then `/plugin install <plugin>@dev-digest-ai-marketplace` for each plugin |
| Shell | The same with `claude plugin …` |
| Team project | The settings below and the command for each teammate |

```json
{
  "extraKnownMarketplaces": {
    "dev-digest-ai-marketplace": {
      "source": { "source": "git", "url": "https://github.com/VilOstreiko/dev-digest-ai-marketplace.git" }
    }
  },
  "enabledPlugins": {
    "my-plugin@dev-digest-ai-marketplace": true
  }
}
```

The Team project tab also has to say:

- Add these keys to the existing `.claude/settings.json`. Don't replace the file.
- The file turns the plugins on but doesn't download them. Each teammate also runs `claude plugin marketplace add …` once, then `claude plugin install <plugin>@dev-digest-ai-marketplace --scope project` for each plugin. Without the first command, the shell doesn't know the marketplace.

An "Auto-update" switch adds `"autoUpdate": true` to the marketplace.

## Design

Dark is the default theme. The switch saves the visitor's choice.

```css
:root {
  --bg: #0b0c0f;
  --bg-elev: #101217;
  --bg-elev2: #161920;
  --bg-hover: #1c2029;
  --border: #23262f;
  --border-strong: #33384380;
  --text: #e8eaef;
  --text-dim: #98a0ae;
  --text-faint: #858d9b;
  --accent: oklch(0.68 0.15 255);
  --accent-fg: #0b0c0f;
  --kind-plugin: oklch(0.72 0.15 255);
  --kind-skill: oklch(0.74 0.14 158);
  --kind-agent: oklch(0.72 0.15 305);
  --kind-command: oklch(0.76 0.14 55);
  --kind-hook: oklch(0.78 0.14 115);
  --kind-mcp: oklch(0.7 0.16 20);
}

[data-theme='light'] {
  --bg: #f6f7f9;
  --bg-elev: #ffffff;
  --bg-elev2: #ffffff;
  --bg-hover: #eef0f4;
  --border: #e2e5ea;
  --border-strong: #c9cdd6;
  --text: #161a20;
  --text-dim: #5a626e;
  --text-faint: #626a76;
  --accent: oklch(0.55 0.17 255);
  --accent-fg: #ffffff;
  --kind-plugin: oklch(0.5 0.16 255);
  --kind-skill: oklch(0.48 0.12 158);
  --kind-agent: oklch(0.51 0.16 305);
  --kind-command: oklch(0.48 0.13 55);
  --kind-hook: oklch(0.48 0.12 132);
  --kind-mcp: oklch(0.5 0.17 20);
}
```

| Element | Values |
| :- | :- |
| Text | IBM Plex Sans, 14px, line height 1.5. IBM Plex Mono for versions, dates, counts, keywords, invocations and commands |
| Headings | Home 40px, Get started 28px, plugin and What's new 26px, artifact 24px, Search 20px. Weight 700, except 600 on Search |
| Header | 58px high, `--bg-elev` at 88% with a 12px blur, bottom border |
| Page width | Home 1080px, Search 1180px, plugin and Bundle 900px, artifact 820px, What's new 760px, Get started 720px. 22px side padding |
| Home search field | 52px high, 560px wide, 12px radius |
| Tiles | Five columns, 12px gap, 12px radius, 26px numbers in `--text` |
| Search layout | 230px sticky filters, 28px gap, cards in columns of at least 320px with a 14px gap |
| Card | `--bg-elev`, 1px `--border`, 13px radius, a separate footer for the buttons. The border becomes `--border-strong` on hover |
| Type badge | Mono 11px, 6px radius, the `--kind-*` color as text over the same color at 15% |
| Command block | Black in both themes, light mono 13px text, 10px radius, a 44px accent button next to it |
| Palette | 600px wide, 14px radius, 12vh from the top, over a dimmed and blurred page. Opens in 0.14s |

- Everything clickable is a link or a button, with a visible focus state.
- Below 900px, the filters move behind a "Filters" button.
- Below 600px, the tiles go in two columns, the command and its buttons stack, and the header search becomes an icon.
- `prefers-reduced-motion` turns animations off.

## Other changes in this repository

| File | Change |
| :- | :- |
| `scripts/validate.mjs` | Fail if `plugin.json` or a marketplace entry sets `skills`, `commands`, `agents`, `hooks`, `mcpServers`, `lspServers`, `outputStyles`, `workflows`, `themes`, `monitors` or `experimental`. Components must be in the standard folders, or "What it runs" could miss one |
| `docs/PLUGIN-GUIDELINES.md` | This rule, and advice on `keywords`, `displayName` and `CHANGELOG.md` |
| `CONTRIBUTING.md` | How to run the site, and the new check in the table |
| `README.md` | A link to the site |
| `.gitignore` | `site/dist/` and the generated files in `site/public/` |

## CI and publishing

- **`.github/workflows/pages.yml`** runs on a push to `master` and by hand. It checks out with `fetch-depth: 0`, runs the generator, builds and deploys with `upload-pages-artifact` and `deploy-pages`. Only the deploy job gets `pages: write` and `id-token: write`. Actions are pinned to a commit SHA.
- **`.github/workflows/validate.yml`** gets a `site` job that generates, builds and tests on pull requests without publishing.
- **Once, by hand:** set **Settings → Pages → Source** to **GitHub Actions**.

## Quality requirements

- At most 200 KB of gzipped JavaScript on Home. Search answers within 50 ms with 500 artifacts.
- WCAG 2.2 AA. The number of results is announced through `aria-live`.
- No requests to other sites, except for images in a README.
- If `catalog.json` doesn't load, show an error, a retry button and a link to GitHub.

## Implementation order

1. Shared module, validator rule, generator and fixtures.
2. Site skeleton, tokens, header, Home with the empty catalog, and publishing.
3. Search, cards, filters and the palette.
4. Plugin and artifact pages with What it runs.
5. What's new, the Atom feed, Get started and Bundle.
6. `llms.txt`, mobile layout, accessibility and docs.

## Acceptance checks

- **Generator:** fixtures cover every component type, an empty catalog, broken frontmatter, a symlink that points outside and an external `source`. Releases are tested in a temporary git repository, with and without `CHANGELOG.md`.
- **Validator:** `npm run validate` passes on this repository and fails when `plugin.json` sets `hooks`.
- **Real data only:** a build from the repository root lists exactly the plugins in `marketplace.json` and contains nothing from the fixtures.
- **Search:** a list of queries with the expected first result, including a full sentence, a typo, only filler words and Cyrillic.
- **Browser tests** run with Playwright on the built site under its real `base`: search to card to copied command, a direct link to a skill, the palette by keyboard, a shared bundle, the empty catalog, a 360px screen, both themes and axe.
- **Untrusted Markdown:** a `<script>` and a `javascript:` link in a fixture README do nothing, in the text and in a Mermaid diagram.
- **By hand, once the first plugin exists:** the copied command installs it on a machine without this marketplace, and the Team project settings work in a clean repository.
