# Six Pals

A family trivia game for 1 to 4 players about the TV series Friends. You share one iPhone or iPad and pass it around. After the first visit it works without internet.

This is an original, fan-made game. It is not connected to the makers of the series, and it uses no pictures, music or script text from it.

## How to play

1. Choose the number of players, and a friend for each.
2. Choose the seasons you have seen. Questions never give away a later season than the latest one you choose. They can mention earlier seasons.
3. Choose the points needed to win and, if you like, a timer. Every game mixes easy and hard questions.
4. Take turns. A wrong answer costs nothing. When someone reaches the target, the others finish the round. A tie goes to sudden death.

Playing alone is a race to the target with as few mistakes as possible.

## Install on iPhone or iPad

1. Open the game's web address in Safari.
2. Tap Share, then Add to Home Screen.
3. Open the game from the Home Screen once while you are online, and wait for "Ready to play offline" at the bottom of the first screen.

## What is where

| Path | What it holds |
| --- | --- |
| `data/season-01.txt` to `season-10.txt` | The questions, one per line, 50 per season |
| `js/game.js` | The rules: turns, final round, sudden death, picking questions |
| `js/app.js` | The screens |
| `js/friends.js` | The six players: name, color and icon |
| `js/figures.js` | The drawings of the six players |
| `css/style.css` | Colors, layout and animations |
| `sw.js` | Keeps a copy of the game on the device for offline play |
| `tests/` | Automatic checks of the rules and the questions |

There is no build step. What is in this repository is exactly what the browser runs.

## Making a change

1. Make a branch and change the files. A question looks like this, with the right answer first:
   `id | episode | level | question | right answer | wrong | wrong | wrong`
2. Run `npm run stamp`. It gives the offline copy a new version, so that devices pick up the change.
3. Run `npm test`, and look at the game with `npm start` at http://localhost:8080.
4. Open a pull request. GitHub runs the tests again. After the merge, the game shows "A new version is ready" the next time someone opens it online.

`node tools/icons.mjs` draws the app icons again if the logo changes. It needs Playwright.
