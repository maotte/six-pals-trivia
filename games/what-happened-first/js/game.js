// The rules of the game. No screen code in here, so it can be tested on its own.
// Turns, the final round and sudden death are the same as in Six Pals.
import { newGame as newTurns, answer, currentPlayer } from '../../six-pals/js/game.js';

export { currentPlayer };

const EPISODES = [24, 24, 25, 24, 24, 25, 24, 24, 24, 18];
const NEAR = 3; // moments fewer episodes apart than this are hard to put in order

/** Turn the moments file into moments. `at` is the place in the whole series. A two-part story counts as one episode. */
export function parseMoments(text) {
  return text.split('\n').filter(l => l.trim() && !l.startsWith('#')).map(line => {
    const [id, episodes, words, picture] = line.split('|').map(p => p.trim());
    const season = Number(id.split('-')[0]);
    const [first, last] = episodes.split('-').map(Number);
    return { id, season, first, last: last ?? first, text: words, picture, at: EPISODES.slice(0, season - 1).reduce((a, b) => a + b, 0) + first };
  });
}

export const open = (moments, season) => moments.filter(m => m.season <= season);
export const when = m => `Season ${m.season}, ${m.last > m.first ? `episodes ${m.first} and ${m.last}` : `episode ${m.first}`}`;
const pickFrom = (list, random) => list[Math.floor(random() * list.length)];

/** settings: { players: [friendId], season, target, learn }. Every line starts with one moment. */
export function newGame(settings, moments, random = Math.random) {
  const sorted = open(moments, settings.season).sort((a, b) => a.at - b.at);
  // Start near the middle of the story, so that new moments can go on both sides.
  const middle = sorted.slice(Math.floor(sorted.length / 4), Math.ceil(sorted.length * 3 / 4));
  const lines = [];
  for (const _ of settings.players) lines.push([pickFrom(middle.filter(m => !lines.flat().includes(m.id)), random).id]);
  return { ...newTurns(settings), lines, asked: lines.flat(), card: null };
}

/**
 * Choose a moment that is not in the line. Best is one that nobody saw in this game,
 * that is not close to a moment in the line, and that was not placed in an earlier
 * game (`used`).
 */
function choose(game, moments, line, used, random) {
  const all = open(moments, game.settings.season);
  const near = line.map(id => all.find(m => m.id === id));
  const cost = m => {
    const gap = Math.min(...near.map(x => Math.abs(x.at - m.at)));
    return (game.asked.includes(m.id) ? 4 : 0) + (gap === 0 ? 5 : gap < NEAR ? 2 : 0) + (used.includes(m.id) ? 1 : 0);
  };
  const choice = all.filter(m => !line.includes(m.id));
  const best = Math.min(...choice.map(cost));
  return pickFrom(choice.filter(m => cost(m) === best), random)?.id;
}

/** Give the player a new moment, never one from their own line. Returns the game and the new list of used ids. */
export function deal(game, moments, used = [], random = Math.random) {
  const all = open(moments, game.settings.season);
  const who = currentPlayer(game);
  let lines = game.lines;
  if (all.every(m => lines[who].includes(m.id))) { // a very long sudden death: start the line again
    lines = lines.map((l, i) => i === who ? l.slice(0, 1) : l);
  }
  if (all.every(m => lines[who].includes(m.id) || used.includes(m.id))) used = used.filter(id => !all.some(m => m.id === id));
  const card = choose(game, moments, lines[who], used, random);
  return { game: { ...game, lines, card, asked: [...game.asked, card] }, used };
}

/** Is `place` right for this moment? 0 is before the first moment of the line. Two moments from one episode can go either way. */
export function fits(line, moment, place) {
  return (place === 0 || line[place - 1].at <= moment.at) && (place === line.length || moment.at <= line[place].at);
}

/** A player can bet when there is a moment to lose. In sudden death the points do not count, so there are no bets. */
export const canBet = game => ['play', 'final'].includes(game.phase) && game.players[currentPlayer(game)].score > 0;

/**
 * Put the moment in the line of the player, and move on to the next turn. A wrong moment goes away again.
 * With a bet, a right place also brings an extra moment (`bonus`), and a wrong place takes one away (`lost`).
 */
export function put(game, moments, place, { bet = false, used = [], random = Math.random } = {}) {
  const who = currentPlayer(game);
  const find = id => moments.find(m => m.id === id);
  const correct = fits(game.lines[who].map(find), find(game.card), place);
  let line = game.lines[who];
  let bonus = null, lost = null;
  if (correct) line = [...line.slice(0, place), game.card, ...line.slice(place)];
  if (bet && canBet(game)) {
    if (correct) {
      bonus = choose(game, moments, line, used, random) ?? null;
      if (bonus) {
        const at = Array.from({ length: line.length + 1 }, (_, i) => i).find(i => fits(line.map(find), find(bonus), i));
        line = [...line.slice(0, at), bonus, ...line.slice(at)];
      }
    } else {
      lost = pickFrom(line, random);
      line = line.filter(id => id !== lost);
    }
  }
  const after = answer(game, correct, { points: (correct ? 1 : 0) + (bonus ? 1 : 0) - (lost ? 1 : 0) });
  return {
    correct, bonus, lost,
    game: { ...after, lines: game.lines.map((l, i) => i === who ? line : l), asked: bonus ? [...game.asked, bonus] : game.asked, card: null },
  };
}
