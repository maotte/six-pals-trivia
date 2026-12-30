// Learn English: finds the harder words in a question and explains them.
// No screen code in here, so it can be tested on its own.

/** The words with help in a piece of text, each one once. */
export const helped = pieces => [...new Set(pieces.filter(p => p.entry).map(p => p.entry.word))];

export function parseWords(text) {
  return text.split('\n').filter(l => l.trim() && !l.startsWith('#')).map(line => {
    const [forms, meaning, spanish, notIn = ''] = line.split(' | ').map(p => p.trim());
    const list = forms.split(', ');
    return { word: list[0], forms: list, meaning, spanish, notIn: notIn.replace('not in ', '').split(', ') };
  });
}

// Words that say too little to give anything away.
const PLAIN = new Set('person people someone something things thing that this with from what when where which does your their them they about have very make makes place more like long small other another take takes tells home time work special together friends friend first'.split(' '));
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const stems = s => new Set((plain(s).match(/[a-z]{4,}/g) ?? []).filter(w => !PLAIN.has(w)).map(w => w.slice(0, 4)));
const share = (a, b) => [...a].some(x => b.has(x));

/**
 * Returns a function that cuts a text of this question into pieces:
 * plain strings and { text, entry } for words with help.
 * An explanation that would link the question to an answer is left out:
 * help inside an answer never repeats the question, and the other way round.
 */
export function wordHelp(entries, question) {
  const forms = new Map(entries.flatMap(e => e.forms.map(f => [f.toLowerCase(), e])));
  const escaped = [...forms.keys()].sort((a, b) => b.length - a.length).map(f => f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const pattern = new RegExp(`\\b(${escaped.join('|')})\\b`, 'gi');
  const asked = stems(question.question);
  const answers = stems(question.answers.join(' '));

  return (text, isAnswer) => {
    const pieces = [];
    let at = 0;
    for (const m of text.matchAll(pattern)) {
      const entry = forms.get(m[0].toLowerCase());
      if (entry.notIn.includes(question.id)) continue;
      if (share(stems(`${entry.meaning} ${entry.spanish}`), isAnswer ? asked : answers)) continue;
      if (m.index > at) pieces.push(text.slice(at, m.index));
      pieces.push({ text: m[0], entry });
      at = m.index + m[0].length;
    }
    if (at < text.length) pieces.push(text.slice(at));
    return pieces;
  };
}
