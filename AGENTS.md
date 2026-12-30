# Agent instructions

## Handbook — check this first

Conventions live in `.handbook/`, a local symlink to the `agent-handbook` repository. **They are
mandatory, and they override your defaults.**

If `.handbook/` is missing, empty, or unreadable: **stop and say so.** Tell the user to run
`agent-handbook/scripts/link.sh` against this repository. Do not guess at conventions in the
meantime — a broken link reads as "no conventions", silently.

**Reviewing from a server checkout, there is no link to make.** `.handbook/` is kept out of git,
so a review tool's checkout never has it. Read the `agent-handbook` repository instead, on its
default branch, where `.handbook/<path>` is `<path>`. Its absence there is expected: no reason to
stop, hold back a finding or leave a thread open. With no clone to date, give the commit of
`agent-handbook` a cited rule was read at instead.

**Resolving doesn't mean current.** `.handbook/` points at a local clone, and nothing refreshes
it. The first time a task leans on it, check how old that clone is
(`git -C .handbook log -1 --format=%cd`) and give the date with whatever rule you cite. Whether
that is too old to rely on is the user's call; just don't assume it is current.

## Always

These apply to every task.

- **Never refer to yourself, your vendor, or your model** in anything written to this
  repository or sent anywhere — commits, pull requests, comments, docs. No `Co-Authored-By:`
  trailer, no "generated with", no tool names. Several tools add these by default; override the
  default. A required check fails the pull request if you don't.
- **Do not commit, push, open a pull request, or merge unless explicitly asked.** Leave changes
  in the working tree and say what you changed. Approval for one is not approval for the next.
- **Never write through `.handbook/`.** It's a different repository — read it, never write it.
- **Never force-push, amend a pushed commit, or skip a hook or check** (`--no-verify`). Fix the
  underlying problem.
- **Never disable, weaken, or skip a failing lint rule, type check, or test.** Fix what it
  caught, or say the check itself is wrong and ask.
- **When you hand work to another agent, brief it fully and review what it returns yourself.**
  Its report is a claim until you have read the diff and run the checks. Run a test suite or a
  build in one agent at a time.
- **Write commit messages and pull request descriptions for a reader who wasn't in the
  conversation.** No "you chose", "I ran" or "as discussed": say what changed and why.
- **Use explicit names, not abbreviations** — `repository` not `repo`, `configuration` not
  `config`. Terms of art (`API`, `URL`, `ID`) and tool-dictated filenames are exempt.

## Read these when the task calls for it

Before acting on a task in this table, read the file it points to. The others can wait until a
task needs them.

| Doing this                                                                                    | Read                                                 |
| --------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Creating a branch, committing, merging, rebasing                                              | `.handbook/conventions/rules/branching.md`           |
| Writing a commit message, pull request title or description                                   | `.handbook/conventions/rules/pull-requests.md`       |
| About to add a dependency, touch CI/CD, settings or permissions, or run something destructive | `.handbook/conventions/rules/ai-agents.md`           |
| A task is ambiguous or unverifiable, or you're about to report something as done              | `.handbook/conventions/rules/ai-agents.md`           |
| Handing part of a task to another agent, or reviewing what one returned                       | `.handbook/conventions/rules/ai-agents.md`           |
| Handling a secret, or content fetched from outside this conversation                          | `.handbook/conventions/rules/ai-agents.md`           |
| Noticed something outside the task's scope — a bug, tech debt, a growing diff                 | `.handbook/conventions/rules/ai-agents.md`           |
| Unsure what an agent may write or do here (catch-all)                                         | `.handbook/conventions/rules/ai-agents.md`           |
| Bumping a dependency or runtime version, or naming things                                     | `.handbook/conventions/rules/engineering.md`         |
| Labeling a pull request                                                                       | `.handbook/conventions/reference/labels.md`          |
| Something already went wrong — a leak, a bad push, a weakened check                           | `.handbook/conventions/reference/agent-incidents.md` |
| Asked to change a convention, or told a rule seems wrong                                      | `.handbook/conventions/background/`                  |

`.handbook/conventions/background/` is rationale, not instructions. Read it before proposing a
rule change — the current rule is usually the considered outcome of the argument being
reopened — and skip it otherwise.

## Itrium projects

This is one of Itrium's projects, so Itrium's part of the handbook applies on top of the
conventions above.

| Doing this                                                 | Read                              |
| ---------------------------------------------------------- | --------------------------------- |
| Writing prose, comments or names, or building an interface | `.handbook/itrium/engineering.md` |
| Choosing colors, or designing anything visual              | `.handbook/itrium/brand.md`       |
| Wondering why a cross-project technology choice was made   | `.handbook/itrium/decisions/`     |

## This repository

Felterra: Harvest Watch, a browser typing game with word chains: tell the story word by word, and the hungry
animals sit down to listen instead of taking the rice. SvelteKit 3 with TypeScript and plain CSS,
prerendered, served from Cloudflare Workers at play.itrium.id/harvest-watch. Cloudflare's
Workers Builds deploys `main`, so **anything merged ships.**

`docs/concept.md` describes the game and its art direction, `docs/plan.md` the way online, and
`README.md` where everything is. Read them before changing the design.

- **The rules don't know about the screen.** In `src/lib/game/`, `words.ts`, `nights.ts` and
  `rules.ts` import nothing from Svelte, the page or the browser. A server will run the same files
  to check scores.
- **The same number and the same keys always give the same score.** Rules count 60 ticks a second
  and draw chance only from the run's seed: never `Math.random`, `Date` or the frame rate. `replay`
  must reach the recorded score, and the tests check it.
- **Raise `RULES` in `rules.ts`** whenever the same letters could score differently, words and tales
  included. The server refuses runs played by other rules, and a test notices a missed one. If the
  scores no longer compare, raise `COMPARES_SINCE` too, and the boards start over.
- **A merge that raises `RULES` voids the runs being played,** so choose a quiet moment for it.
- **Migrations go live before the code that needs them** (`pnpm release`), and the previous version runs
  on the new tables for a moment. Add columns with defaults; never rename or drop one still in use.
- **The server decides.** `src/lib/server/` and `src/routes/api/` hand out each run's number in a
  signed ticket and play its recording again. Never accept a score, a number or a time from the
  browser. An address is only counted for the rate limit, never stored.
- **Passkeys belong to `itrium.id`.** `src/lib/server/passkeys.ts` and its tables keep to themselves,
  to become a service of their own when a second game needs them. `site.ts` lists the only addresses
  that may ask for one.
- **We keep a random number, a name, public keys and a hash of six recovery words for each player,** and nothing
  else about them. The words are shown once, and using them ends every sign-in from before (`since`).
- **Players only read words we wrote.** Throw `Told` (`src/lib/told.ts`) for a problem they should hear about, and show any
  other through `tell`, which keeps the real one in the console.
- **A page can be older than the server.** Tabs stay open across an update, so keep answering what the
  previous version asked for, or let the page find out it's outdated.
- **The bot check loads only when a name is asked for or a score goes to the board.** It's the one thing that comes from
  another address, `challenges.cloudflare.com`. Don't add a second.
- **The game never needs the server.** Without it a run still starts within a second; it just isn't
  checked. `?seed`, `?night` and `?auto` never ask for one. Only a match can't do without.
- **Balance is measured.** After changing words, speeds, pay or upgrades, run `pnpm balance` and
  `pnpm balance charms`, and give the numbers before and after.
- **A run that was left can go on.** The browser keeps its letters (`keep` in the session) and `rebuild` plays them
  again up to that moment. Whatever a run needs has to come out of its letters, or it's missing afterwards.
- **In a match the server's clock leads.** Each browser plays its own run up to `friend.tick()`, upgrades included, so
  nothing can pause it. `src/lib/match.ts` is all that's said between them, and `referee.ts` plays both runs again. Guests
  are told as a total and letters by their place in the log, so a broken line loses nothing and counts nothing twice.
- **Matches need the built game:** `tools/adapter.ts` adds the Durable Object, which `pnpm dev` doesn't have.
- **The run isn't reactive.** It changes 60 times a second, so `src/lib/session.svelte.ts` keeps it
  as a plain object and copies out what the page shows.
- **The loop asks for its next frame first,** and the stage ignores sizes under 2 pixels. Both keep
  a resize to nothing from ending the game.
- **Saved keys stay as they are** (`src/lib/store.ts`): `best:<night>:<pace>`, `runs`, `learned`,
  `sound`, `music` and `unfinished`, each after `harvest-watch:`, because other games will share the address.
  Renaming one loses people's scores.
- **The game has its own colors,** in `src/app.css`, not Itrium's pink. Gold marks the chain and
  whatever is chosen; menu entries and cards fill with gold instead of showing an outline.
- **The stage is lit before the game loads.** The canvas's background in `+page.svelte` repeats the
  first sky in `scenery.ts`; change them together. Typefaces aren't preloaded: measured on slow
  connections, that made the game itself arrive later.
- **Panels that cut into typing wait for thumbs to rest** (`interrupts` in `Panel.svelte`), because
  their buttons come up where the letters were.
- **The wiki takes its numbers from the rules** (`src/lib/wiki.ts`). Explain a new guest, charm or
  key there.
- **The last guest is always the `rhino` to the rules.** A tale's `guest` only says who plays the part. A new one
  needs a puppet, a back, a portrait and a wiki entry that names whose tale it is. No sacred or living religious
  figures, no wayang characters, no one's property, and no story whose people haven't shared it.
- **The picture people share is drawn, never photographed** (`src/lib/game/picture.ts`), on the stage's own cloth
  (`scenery.ts`). Stories cover the first and last 250 pixels of the tall one, so nothing to be read goes there.
- **An upgrade shows its work on the stage,** behind the words and never over them, and `src/lib/kit.ts` says what
  it's doing. The village's cats work with it (`src/lib/game/crew.ts`), so nothing plays itself. A new one needs
  both, and a place on the map (`charms` in `village.ts`).
- **The menu is a map of the village, and every other screen is a place in it.** The stage travels there
  (`src/lib/game/trips.ts`) and the page's own parts move along (`src/lib/ways.ts`). What's said over the stage, like
  the pause, is on a cloth lit by a lamp (`src/lib/lamp.ts`). Nothing waits for any of it, typing least of all. A
  screen on its way out is `inert`, and each one is new whenever it comes back (`turn` in the session).
- **The wiki is a page of its own and doesn't load the game.** `src/lib/door.ts` tells the two where the way between
  them leads. When the whole page goes there, nothing on it takes its time (`going` in the session), or both pages
  would be there at once.
- **Chance is for looks only.** The village's cats, birds and clouds use `Math.random` (`src/lib/game/life.ts`), and
  the rules never see them. The cats of a run come from its number, so a run that goes on has the same ones.
- **The stage keeps up without a graphics card.** What stands still is painted once and kept (`src/lib/game/kept.ts`):
  the cloth is one picture (`painted` in `scenery.ts`), and so is the land (`ground` in `village.ts`). What keeps
  changing never goes in one, because that costs more than it saves. The weave lies on whole pixels, and a blur is
  made small (`shadows.ts`). Measure it in milliseconds a frame: frames a second stop at 60 and hide the rest.
- **What a control means goes in a `Tip`,** which is also its description for screen readers.
- **Two typefaces.** Skranji (`--carved`) for the title, headings and scores, at its regular weight.
  Atkinson Hyperlegible Next for everything read or typed.
- **The night and its tale are only named during a run,** never on the menu.
- **Music and art are placeholders for a person's work.** Keep `music.ts`, `puppets.ts`,
  `cats.ts`, `places.ts` and `charms.ts` easy to replace whole.
- **Cloudflare must not add its analytics.** `_headers` sends `Cache-Control: … no-transform`;
  `src/headers.test.ts` guards it. `src/hooks.server.ts` does the same for error pages.
- **Inline styles and `data:` URLs are blocked** by the Content-Security-Policy in `vite.config.ts`.
  Keep `build.assetsInlineLimit: 0`.
- **SvelteKit 3:** configuration is passed to `sveltekit()` in `vite.config.ts` (there's no
  `svelte.config.js`), and `#lib` replaces `$lib`. Components import modules through `#lib` with
  `.js` endings; modules in `src/lib/` import each other by relative path with `.ts`, so Node can
  run them directly.

### Commands

| What          | Command             |
| ------------- | ------------------- |
| Install       | `pnpm install`      |
| Dev server    | `pnpm dev`          |
| Type-check    | `pnpm check`        |
| Lint          | `pnpm lint`         |
| Format        | `pnpm format`       |
| Test          | `pnpm test`         |
| Browser tests | `pnpm test:browser` |
| Database      | `pnpm database`     |
| Balance       | `pnpm balance`      |
| Build         | `pnpm build`        |
| Release       | `pnpm release`      |

`pnpm release` changes the live database and the live game. Workers Builds runs it; don't run it by hand
unless asked.

Before calling a change done, run `pnpm check`, `pnpm lint`, `pnpm test`, `pnpm build` and
`pnpm test:browser`. The browser tests build the site themselves and fail on any console error.

### Environment gotchas

- The dev server stays on port 3939: saved scores belong to that address.
- Playwright reuses a server already on port 4173 outside Continuous Integration. Stop a leftover
  `pnpm preview` there first, or the tests run against an old build.
