// The rules of the game. No screen code in here, so it can be tested on its own.
// Turns, the final round and sudden death are the same as in Six Pals.
import { newGame as newTurns, answer, currentPlayer } from '../../six-pals/js/game.js';

export { currentPlayer };

const EPISODES = [24, 24, 25, 24, 24, 25, 24, 24, 24, 18];
const NEAR = 3; // moments fewer episodes apart than this are hard to put in order

/** Turn the moments file into moments. `at` is the place in the whole series. A two-part story counts as one episode. */
export function parseMoments(text) {
  return text.split('\n').filter(l => l.trim() && !l.startsWith('#')).map(line => {
    const [id, episodes, words] = line.split('|').map(p => p.trim());
    const season = Number(id.split('-')[0]);
    const [first, last] = episodes.split('-').map(Number);
    return { id, season, first, last: last ?? first, text: words, at: EPISODES.slice(0, season - 1).reduce((a, b) => a + b, 0) + first };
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
 * Give the player a new moment. It is never one from their own line. Best is one that
 * nobody saw in this game, that is not close to a moment in the line, and that was not
 * placed in an earlier game (`used`). Returns the game and the new list of used ids.
 */
export function deal(game, moments, used = [], random = Math.random) {
  const all = open(moments, game.settings.season);
  const who = currentPlayer(game);
  let lines = game.lines;
  let choice = all.filter(m => !lines[who].includes(m.id));
  if (!choice.length) { // a very long sudden death: start the line again
    lines = lines.map((l, i) => i === who ? l.slice(0, 1) : l);
    choice = all.filter(m => !lines[who].includes(m.id));
  }
  if (choice.every(m => used.includes(m.id))) used = used.filter(id => !all.some(m => m.id === id));
  const line = lines[who].map(id => all.find(m => m.id === id));
  const cost = m => {
    const gap = Math.min(...line.map(x => Math.abs(x.at - m.at)));
    return (game.asked.includes(m.id) ? 4 : 0) + (gap === 0 ? 5 : gap < NEAR ? 2 : 0) + (used.includes(m.id) ? 1 : 0);
  };
  const best = Math.min(...choice.map(cost));
  const card = pickFrom(choice.filter(m => cost(m) === best), random).id;
  return { game: { ...game, lines, card, asked: [...game.asked, card] }, used };
}

/** Is `place` right for this moment? 0 is before the first moment of the line. Two moments from one episode can go either way. */
export function fits(line, moment, place) {
  return (place === 0 || line[place - 1].at <= moment.at) && (place === line.length || moment.at <= line[place].at);
}

/** Put the moment in the line of the player, and move on to the next turn. A wrong moment goes away again. */
export function put(game, moments, place) {
  const who = currentPlayer(game);
  const find = id => moments.find(m => m.id === id);
  const correct = fits(game.lines[who].map(find), find(game.card), place);
  const lines = correct ? game.lines.map((l, i) => i === who ? [...l.slice(0, place), game.card, ...l.slice(place)] : l) : game.lines;
  return { correct, game: { ...answer(game, correct), lines, card: null } };
}
