# Plan: putting Harvest Watch online

What has to be true for people to compete fairly, and the order to build it in. The game itself is in [concept.md](concept.md).

## Stack

| Part                 | Now                                                | Online                                                    |
| -------------------- | -------------------------------------------------- | --------------------------------------------------------- |
| Rules, words, nights | TypeScript, no dependencies                        | The same modules, run by both the browser and the server  |
| Drawing              | Canvas 2D                                          | The same                                                  |
| Sound                | Web Audio, made in code                            | The same, until a musician's recordings replace the music |
| Menus and pages      | SvelteKit with Svelte 5, as on itrium.id and Amber | The same                                                  |
| Hosting              | Cloudflare Workers, serving files only             | The same, with a server                                   |
| Data                 | This browser, and checked runs in Cloudflare D1    | Cloudflare D1, a SQLite database                          |
| Bot check            | None                                               | Cloudflare Turnstile, plus our own checks                 |
| Tests                | Vitest for the rules, Playwright for the page      | The same, and the server's own                            |

It lives at `play.itrium.id/harvest-watch`, so later browser games have a home beside it.

No game engine and no WebSockets: nothing in a daily field happens live between players.

## A ranked run

1. **Begin.** The browser asks to start. The server draws a random number for this run, and answers with it and a signed ticket: which night, which number and when it was handed out. Whether it was played with a keyboard or by touch comes with the recording; the server can't tell either way. The words, guests and charms all come from that number.
2. **Play.** Everything happens in the browser. The connection can drop without spoiling the run.
3. **Finish.** The browser sends the ticket and the recording: every letter and when it was typed, about 6 KB. It doesn't send a score, because the server works that out.
4. **Check.** The server plays the recording again, checks the clock and the rhythm, and holds the result for a day.
5. **Save.** The player picks a name, letters and digits only, and makes a passkey, or signs in with one. Turnstile is checked here. The result moves to the board.

**The server draws the number, never the browser.** Otherwise a player could try thousands and keep the luckiest. Each player can only begin so many runs an hour, and a run left unfinished still counts toward that.

**Play as often as you like; the best run of the day counts.** Every run has new words, so there's nothing to memorize. Some runs are luckier than others, and more tries help. That's the price of a game you can keep playing.

**A day** runs from midnight to midnight UTC, which is 7 in the morning in Jakarta. A run counts for the night it began in.

## Stopping cheats

| Check                                               | Stops                                          |
| --------------------------------------------------- | ---------------------------------------------- |
| The server replays the recording                    | Made-up scores and edited runs                 |
| The ticket's clock against the run's length         | Runs finished faster than they could be played |
| Rhythm: speed, evenness, time to find the next word | Simple scripts                                 |
| Turnstile when joining and saving                   | Scripts without a real browser                 |
| Rate limits                                         | Floods                                         |
| Removing a player                                   | Whoever gets through anyway                    |

- Turnstile passes last five minutes and work once, so it is asked for at joining and at saving, and not at the start. The server must verify each one.
- Cloudflare's rate limits count separately in each of its locations. They slow a flood; they aren't an exact quota.
- Odd results are held for a person to look at, never deleted by a rule alone. Fast people exist.
- **What still gets through:** a patient script that types like a person. The first board accepts that.

## Sign-in

- Playing needs nothing. Saving a score needs a name and a passkey on `itrium.id`, so a later Itrium game can use the same one.
- The server keeps a random player number, the name and public keys. No email address. Whoever loses their passkey comes back with six recovery words, shown once on a palm leaf. We keep only a hash of them. Using them replaces every old passkey, ends every sign-in from before, and brings new words.
- Every page that asks for the passkey is checked against a list of our own addresses.
- It starts as a separate module with its own tables inside this game. It becomes its own service when a second game needs it, and not before.
- SimpleWebAuthn doesn't list Cloudflare Workers as supported, but version 14.2 makes and checks passkeys in Cloudflare's local runtime, and refuses a spoiled signature.

## Data

- `players`: number, name, when they joined, whether they're hidden, a hash of their recovery words, and since when a sign-in counts
- `passkeys`: public key, its player, when it was last used
- `results`: night, the run's number, keyboard or touch, until dawn or endless, the rules' version, language, player, score, longest chain, listeners, state (held, shown or hidden)
- `recordings`: the letters behind a result. Kept for each board's top hundred; the rest are deleted after 30 days.

Names are checked against a list of blocked words, and can be reported.

## Cost

It should fit Cloudflare's free plan to begin with: 100,000 requests and 100,000 database rows written a day, and Turnstile is free. The tightest limit is 10 ms of processor time a request. Replaying a run takes about 0.4 ms in Cloudflare's runtime on a fast laptop, 0.7 ms at worst. On Cloudflare itself a whole check takes 2 to 3 ms, and 7 to 12 ms for the first few after a quiet spell. The paid plan starts at 5 US dollars a month.

## Order of work

1. **Move in.** Done: SvelteKit and TypeScript, the same game. Still to do: try it on a real iPhone and Android phone.
2. **Online without a board.** Done: the server hands out runs and checks them.
3. **The board.** Built: passkeys, names, Turnstile, and eight boards: tonight's and all time, until dawn and endless, for keyboard and for touch. When the rules change what words pay, the boards start over.
4. **Looking after it.** A page for held results, reports and removing players, instead of commands. A weekly board, and deleting old recordings.
5. **Indonesian.** Its own words, balance and board.

**Stop point:** a month after the board opens, if a few dozen people aren't playing daily, stop before building live matches.

## To decide

- **Tales.** Fourteen exist, two weeks without a repeat. More are welcome.
