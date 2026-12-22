# Felterra: Harvest Watch

A browser typing game: a new tale every night, and new words every run. The local prototype in this folder plays it; there are no accounts, leaderboard or server yet. The first drawings are in `style/`.

## The story

The forest is shrinking, so the animals who lived there come down to the rice at harvest time. They aren't wicked. They're hungry.

The village can't fight them and doesn't want to. It has something better: the Elder's shadow play. Nobody steals rice while they're listening to a good story.

Tonight the Elder has lost his voice, so you tell it. Each animal comes with a word. Say it, and the animal's shadow stops, sits down in front of the screen and listens. Miss it, and they reach the granary and leave with a sack.

- **Why words chain:** a good teller never pauses. Each word picks up where the last one ended.
- **Why a mistake matters:** you stumbled, and the listeners noticed.
- **Why it lasts all night:** if the story holds until dawn, the rice is safe, and the village shares it with everyone who stayed.

Nobody is hurt, and nobody is the villain. Everyone is equal in Felterra, including whoever came to eat the rice.

## A night

1. **Title.** The game's name and three words to type: play, learn, records. No story here.
2. **Six scenes and a finale.** Dusk to deep night. After three of them, pick one of three charms: the storyteller's instruments and tricks. There are ten, none is offered twice in a night, and each one stands beside the granary and can be seen doing its work.
3. **The finale** is the guest who won't sit down, carrying the tale's last sentence. A different guest for different tales.
4. **Dawn.** The lamp goes out, the screen turns pale, and the listeners you won over eat together. More listeners, a fuller scene.

Tales are short and written by hand: a title, an opening line, a finale and a closing line. The words of the night suit its tale. They don't form a readable story, and we don't pretend they do.

## The look

- **A lamplit cloth screen.** Everything on it is a dark silhouette with holes cut for the light. Jointed limbs, visible rods.
- **Nothing competes with the words.** They sit on cream labels, clear of the dark puppets, and a word that would carry the chain on has a gold one. Scenery stays low in contrast.
- **Gold is the lamp's own color, and it means the chain:** the thread, the letter to carry on from, and the words that would. In menus it marks what's chosen. No outlines.
- **The night is the clock.** Amber at dusk, red, deep plum, then pale dawn.
- **The audience is the score you can see.** It starts empty and fills up.
- **Our own characters.** Inspired by the craft of Javanese and Balinese shadow puppets, without copying their sacred or traditional figures.
- **Two typefaces.** Skranji looks cut with a knife, like the puppets: the title, headings and scores. Atkinson Hyperlegible Next is for everything read or typed, because it keeps letters like l and I apart. No pixel art.

## The sound

Bronze, drum and bamboo flute. Each word in a chain plays the next note, so a long chain is a melody. The band shares the chain's five tones, and more of it joins in as the night deepens.

The music is a placeholder, made in code. We want a musician to write the real thing.

## Decided

- Word chains are the center of the game.
- Every run draws new words, guests and charms. The tale is what everyone shares that night.
- Keyboard and touch in version one, with separate boards.
- Guests play right away. A passkey on `itrium.id` saves a score.
- Prototype first: local, no server.
- An Indonesian mode comes later, with its own words, balance and board.

## To settle while prototyping

- Two words on screen may start with the same letter, which chains need. The nearest one is picked first, and the second letter can switch to the other.
- The field is a fixed size, so every player gets the same game.
- Whether chains are fun at 30, 60 and 100 words a minute.
