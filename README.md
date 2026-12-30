# Amigos Games

A home page with fan-made family games about the TV series Friends, for one shared iPhone or iPad. After the first visit everything works without internet.

| Game | What it is |
| --- | --- |
| Six Pals | Trivia for 1 to 4 players about the TV series Friends, with 75 questions per season |
| Group Hug | Word puzzles to solve together: sort 16 words into four hidden groups. 40 puzzles, four per season |
| What Happened First? | Put moments from the series in the right order, for 1 to 4 players or one team. 200 moments, 20 per season |
| Race Around New York | A board game with a dado (a die) for 1 to 4 players: questions, acting, describing and surprises on the way home |

These are original, fan-made games. They are not connected to the makers of the series, and they use no pictures, music or script text from it.

## How to play Six Pals

1. Choose the number of players, and a friend for each.
2. Choose the seasons you have seen. Questions never give away a later season than the latest one you choose. They can mention earlier seasons.
3. Choose the points needed to win and, if you like, a timer. Every game mixes easy and hard questions.
4. Take turns. A wrong answer costs nothing, and the right answer stays secret. A missed question can come back in a later game. When someone reaches the target, the others finish the round. The most points win, and a tie goes to sudden death.
5. **Steals:** after a miss, the next player can try the same question for a bonus point, and still gets their own turn. A failed steal costs nothing. There are no steals in sudden death.

The player figures race to the finish between the turns.

With **Learn English** on, harder words are underlined. Tap one for a simple meaning and the Spanish word. In an answer, tap the **?** instead. You can also listen to a word. The clock waits while you read. At the end you see the words you tapped, and you can practice them in a short matching round. It does not change who won.

Playing alone is a race to the target with as few mistakes as possible.

## How to play Group Hug

1. Choose how far you have watched. Puzzles never give away a later season.
2. Tap four words that belong together, then Check. Some words seem to fit in two groups, but only one way to sort all 16 works.
3. Stuck? A hint gives the name of a group, and a second hint solves that group, after you say you are sure. Fewer misses and hints give more stars. You cannot lose.
4. Each group you find gives hearts: one for the first, two for the next in a row, and so on. A miss, or a hint that solves a group, starts the count again. Ten hearts is the most for one puzzle.
5. At the end you see how each group fits the series.

With **Learn English** on, tapping a word also shows a simple meaning and the Spanish word. Tap the speaker to hear it in English. At the end you can practice the words of the puzzle.

## How to play What Happened First?

1. Choose the number of players, a friend for each, and how far you have watched. To play as one team, choose 1 player.
2. Everyone starts with one moment in their own line. In your turn you get a new moment. Tap the place where it belongs, then Check.
3. In the right place, the moment stays in your line and you get a point. In the wrong place it goes away, and the right place stays secret. As your line grows, it gets harder.
4. Are you sure? Once you have a moment to lose, you can bet on your place. If you are right, you get an extra moment in your line. If you are wrong, you lose one.
5. When someone reaches the target, the others finish the round. The most moments win, and a tie goes to sudden death.

Two moments from the same episode can go in either order. **Learn English** works as in Six Pals, and the speaker reads the whole moment aloud.

## How to play Race Around New York

1. Choose the number of players, a friend for each, how far you have watched and how long the race is.
2. Tap or swipe the dado. It says its number in English, and with **Learn English** on also in Spanish. Your figure walks that many squares.
3. The card of the square opens by itself. Do what it says. A right answer, or a word that the others guess, brings you 2 squares ahead. A miss costs nothing, and the right answer stays secret. The subway takes you 3 squares ahead, and a surprise can be good or bad.
4. The first one home wins at once. You do not need the exact number.

Playing alone is a race home in as few turns as possible, without the acting and describing squares.

## Install on iPhone or iPad

1. Open the web address in Safari.
2. Tap Share, then Add to Home Screen.
3. Open it from the Home Screen once while you are online, and wait for "Ready to play offline" at the bottom of the home page.

## What is where

| Path | What it holds |
| --- | --- |
| `index.html`, `home/` | The home page. `home/games.js` is the list of games |
| `shared/offline.js` | Offline play and updates, for the home page and all games |
| `shared/cast.js`, `cast.css` | The player figures in every game: they race, cheer and slump |
| `sw.js` | Keeps a copy of everything on the device |
| `games/six-pals/data/` | The questions, one per line, one file per season |
| `games/six-pals/data/words.txt` | Word help: the word, a simple meaning and the Spanish |
| `games/six-pals/js/words.js`, `match.js` | Finding the words in a question, and the matching round |
| `games/six-pals/js/game.js` | The rules: turns, final round, sudden death, picking questions |
| `games/six-pals/js/app.js` | The screens |
| `games/six-pals/js/friends.js`, `figures.js` | The six players: name, color, icon and drawing |
| `games/six-pals/css/style.css` | Colors, layout and animations |
| `games/group-hug/data/puzzles.txt` | The puzzles: four groups each, with their words and story |
| `games/group-hug/data/words.txt` | Word help for the puzzles |
| `shared/speak.js` | Reads a word aloud with a voice on the device |
| `games/group-hug/js/game.js`, `app.js` | The rules and the screens of Group Hug |
| `games/what-happened-first/data/moments.txt` | The moments, with their season and episode, in the order of the series |
| `games/what-happened-first/js/pictures.js` | The drawings on the photo cards. The last part of each line in `moments.txt` names one |
| `games/what-happened-first/data/words.txt` | Word help for the moments, on top of the words of Six Pals |
| `games/what-happened-first/js/game.js`, `app.js` | The rules and the screens. Turns, players and most styles come from Six Pals |
| `games/race/data/cards.txt`, `surprises.txt` | The words to act out or describe, and the surprise cards. The questions and moments come from the other games |
| `games/race/js/game.js`, `app.js` | The rules and the screens of the race |
| `games/race/js/say.js` | The dado says its number in English and Spanish |
| `tests/` | Automatic checks of the rules, the questions and the offline file list |

There is no build step. What is in this repository is exactly what the browser runs.

## Adding a game

1. Put it in its own folder under `games/`.
2. Add it to the list in `home/games.js`.
3. Add its files to `FILES` in `sw.js`. A test fails if one is missing.

## Making a change

1. Make a branch and change the files. A question looks like this, with the right answer first:
   `id | episode | level | question | right answer | wrong | wrong | wrong`
2. Run `npm run stamp`. It gives the offline copy a new version, so that devices pick up the change.
3. Run `npm test`, and look at the result with `npm start` at http://localhost:8080.
4. Open a pull request. GitHub runs the tests again. After the merge, the page shows "A new version is ready" the next time someone opens it online.

`node tools/icons.mjs` draws the app icons again if the logo changes. It needs Playwright.
