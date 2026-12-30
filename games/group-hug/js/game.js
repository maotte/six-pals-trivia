// The rules of the game. No screen code in here, so it can be tested on its own.
import { shuffle } from '../../six-pals/js/game.js';

/** Turn the puzzle file into puzzles: { id, number, season, groups: [{ name, words, story }] }. */
export function parsePuzzles(text) {
  const puzzles = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const head = line.match(/^\[(\d+)-(\d+)\]$/);
    if (head) puzzles.push({ id: `${head[1]}-${head[2]}`, number: puzzles.length + 1, season: Number(head[1]), groups: [] });
    else {
      const [name, words, story] = line.split('|').map(p => p.trim());
      puzzles.at(-1).groups.push({ name, words: words.split(',').map(w => w.trim()), story });
    }
  }
  return puzzles;
}

/** `found` holds group numbers, `named` the groups whose name was given as a hint. */
export function newGame(puzzle, random = Math.random) {
  return { id: puzzle.id, order: shuffle(puzzle.groups.flatMap(g => g.words), random), found: [], named: [], tried: [], misses: 0, hints: 0, streak: 0, hearts: 0 };
}

export const isOver = game => game.found.length === 4;
const key = words => [...words].sort().join('|');
const find = (game, puzzle, i) => ({
  ...game, found: [...game.found, i], order: game.order.filter(w => !puzzle.groups[i].words.includes(w)),
});

/** Check four words. The result is 'found', 'again' (tried before, costs nothing), 'close' (three fit) or 'miss'. */
export function guess(game, puzzle, words) {
  const i = puzzle.groups.findIndex(g => words.every(w => g.words.includes(w)));
  if (i >= 0) {
    // Each group in a row without a miss gives one heart more than the one before. Older saved games have no streak.
    const streak = (game.streak ?? 0) + 1;
    return { result: 'found', group: i, game: { ...find(game, puzzle, i), streak, hearts: (game.hearts ?? 0) + streak } };
  }
  if (game.tried.includes(key(words))) return { result: 'again', game };
  const close = puzzle.groups.some(g => words.filter(w => g.words.includes(w)).length === 3);
  return { result: close ? 'close' : 'miss', game: { ...game, tried: [...game.tried, key(words)], misses: game.misses + 1, streak: 0 } };
}

/** The first hint gives the name of the easiest group left. The next one solves that group, which gives no hearts and ends the streak. */
export function hint(game, puzzle) {
  const open = game.named.find(i => !game.found.includes(i));
  const next = { ...game, hints: game.hints + 1 };
  if (open !== undefined) return { result: 'found', group: open, game: { ...find(next, puzzle, open), streak: 0 } };
  const group = puzzle.groups.findIndex((_, i) => !game.found.includes(i));
  return { result: 'named', group, game: { ...next, named: [...game.named, group] } };
}

/** Three stars for at most one miss or hint, two for at most four, else one. */
export function stars({ misses, hints }) {
  const n = misses + hints;
  return n <= 1 ? 3 : n <= 4 ? 2 : 1;
}
