// Reads an English word aloud with a voice that is on the device, so it also works offline.
const api = globalThis.speechSynthesis;

const voice = () => {
  const list = (api?.getVoices() ?? []).filter(v => /^en[-_]/i.test(v.lang) && v.localService);
  return list.find(v => /^en[-_]US/i.test(v.lang)) ?? list[0];
};
export const canSpeak = () => !!api && !!globalThis.SpeechSynthesisUtterance;

export function speak(text) {
  if (!canSpeak()) return;
  api.cancel();
  const say = new SpeechSynthesisUtterance(text);
  say.lang = 'en-US';
  say.rate = .85;
  const v = voice();
  if (v) say.voice = v;
  api.speak(say);
}
api?.getVoices(); // some browsers load the voices only after the first question

export const SPEAKER = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 9q2.500 3 0 6M18.500 6.500q5 5.500 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
