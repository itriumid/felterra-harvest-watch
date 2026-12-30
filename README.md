# Felterra: Harvest Watch

A browser typing game: tell the Elder's story, word by word, and the hungry animals sit down to listen instead of taking the rice. Start each word with the last letter of the one before to grow a chain.

The idea is in [docs/concept.md](docs/concept.md), and how it goes online is in [docs/plan.md](docs/plan.md).

## Play

Play it at [play.itrium.id/harvest-watch](https://play.itrium.id/harvest-watch).

To run it yourself, it needs Node 24 or newer, and pnpm. Run `pnpm install` and `pnpm database` once, then:

- `pnpm dev`, and open http://localhost:3939/harvest-watch
- `pnpm build && pnpm preview` for live matches, which the development server can't run
- `pnpm phone` also lets phones on the same Wi-Fi open it, at the address it prints
- `pnpm test` checks the rules, and `pnpm test:browser` plays the built game in Chrome, Safari's engine and two phones (`npx playwright install` gets the browsers)
- `pnpm check` and `pnpm lint` check the types and the style
- `pnpm balance` plays 40 nights with stand-in typists of different speeds and habits; `pnpm balance charms` shows what each upgrade is worth, until dawn and in endless, against another one from the same offer

Every run has new words. Adding `?seed=5` fixes them, `?night=2` opens another evening's tale, and `?auto=60` plays by itself at 60 words a minute, with `&kit=gong,echo` to start with those upgrades and `&endless` to play without a dawn. On your own computer, `?types=60` types for you in a match, so two windows can play each other.

## Where things are

SvelteKit with TypeScript, prerendered. The game itself, in `src/lib/game/`, knows nothing about Svelte or the page:

- `words.ts`: the words
- `nights.ts`: the tales, and how one telling is made from a number
- `rules.ts`: the whole game without a screen; a recorded run plays back to the same score, which is how a server will check it
- `stage.ts`: everything that's drawn, sixty times a second, on what `scenery.ts` paints; `picture.ts` draws the one people share
- `village.ts`, `places.ts`, `trips.ts`: the map, what stands on it, and the ways between its places
- `life.ts`, `cats.ts`: who walks around there, the birds and the clouds
- `crew.ts`: the cats who put the upgrades to work
- `kept.ts`: pictures of what stands still, so it's only painted once
- `puppets.ts`, `shadows.ts`, `seats.ts`, `charms.ts`: the guests on the cloth, on their way to it and in front of it, and the upgrades' pictures
- `sound.ts`: the sounds, made in the browser
- `music.ts`: placeholder music, kept apart so a musician's work can replace it whole
- `typists.ts`: the stand-in players

The server, which hands out runs and checks them:

- `src/routes/api/`: what the browser asks
- `src/lib/server/`: tickets, playing a recording again, names, passkeys, recovery words, the bot check and the board
- `src/lib/server/referee.ts`, `match.ts`: who wins a live match, and the Durable Object it lives in; `tools/adapter.ts` puts that in the built Worker
- `migrations/`: the database

Around it:

- `src/lib/session.svelte.ts`: which screen is up, the run being played, and the loop that moves it on
- `src/lib/kit.ts`: what each upgrade is doing right now, in words
- `src/lib/ways.ts`, `lamp.ts`: how a screen moves along with the stage, and how what's said over it lights up
- `src/lib/pointing.ts`: what's pointed at, with the mouse or the keyboard
- `src/lib/door.ts`: where the way from the map to the wiki leads
- `src/lib/share.ts`: sending the picture of a run to friends
- `src/lib/online.ts`: asking the server for runs, and having them checked
- `src/lib/match.ts`, `friend.svelte.ts`: what's said in a live match, and the line to the friend
- `src/lib/board.svelte.ts`, `turnstile.ts`: the board, signing in and the bot check, as the page sees them
- `src/lib/told.ts`: what players are told when something goes wrong, and whether the page is older than the game
- `src/lib/components/`: the screens
- `src/routes/+page.svelte`: the page, and the keyboard
- `src/lib/wiki.ts`, `src/routes/wiki/`: what the wiki says, with its numbers taken from the rules, and its page
- `src/lib/names.ts`: what a player's name may be

## Going live

Cloudflare's Workers Builds deploys `main` itself, so merging a pull request publishes it. In the Worker's build settings:

- **Build command:** `pnpm test && pnpm build`
- **Deploy command:** `pnpm release`, which brings the live database up to date and then deploys
- **Builds for other branches:** off, because there's only one database
- **API token:** one that may also edit D1. The token Cloudflare makes by itself may not, and the release would stop at the database.

If something goes wrong, fix it with another pull request. A version from before endless would mix up the boards.

## Looking after the board

There's no page for this yet, only the database. Runs that were too fast or too even wait to be looked at, once a player has put their name on them. Runs nobody claims are deleted after a day.

```sh
npx wrangler d1 execute DATABASE --remote --command "SELECT results.id, name, night, pace, score FROM results JOIN players ON players.id = player WHERE state = 'held' AND rules >= 5"
```

To approve one, set its `state` to `shown`. Whether it's the player's best is worked out by the board:

```sh
npx wrangler d1 execute DATABASE --remote --command "UPDATE results SET state = 'shown' WHERE id = 'the run'"
```

Set it to `hidden` to turn it down, or set a player's `hidden` to 1 to take them off every board.

The boards show only runs by rules that pay alike, counted from `COMPARES_SINCE` in `rules.ts`. Earlier runs stay in the database, and approving one wouldn't show it, so the first command leaves them out: raise its number along with `COMPARES_SINCE`.

## License

The code is free software under the [GNU General Public License, version 3](LICENSE). The typefaces are under the SIL Open Font License: Skranji and Atkinson Hyperlegible Next in the game, and Plus Jakarta Sans in the [first drawings](docs/style/jakarta-license.txt).

Made by [Itrium](https://itrium.id).
