// The dado says its number in English and then in Spanish, with voices on the device.
const api = globalThis.speechSynthesis;
export const NUMBERS = [null, ['one', 'uno'], ['two', 'dos'], ['three', 'tres'], ['four', 'cuatro'], ['five', 'cinco'], ['six', 'seis']];

function line(text, lang) {
  const say = new SpeechSynthesisUtterance(text);
  const voices = api.getVoices().filter(v => v.localService && v.lang.toLowerCase().startsWith(lang.slice(0, 2)));
  const voice = voices.find(v => v.lang.replace('_', '-') === lang) ?? voices[0];
  say.lang = lang;
  say.rate = .9;
  if (voice) say.voice = voice;
  return say;
}
const works = () => api && globalThis.SpeechSynthesisUtterance;

/** Call this inside a tap. iPhone and iPad only speak later if they were asked during a tap. */
export function wakeVoice() {
  if (!works()) return;
  const quiet = line(' ', 'en-US');
  quiet.volume = 0;
  api.speak(quiet);
}
export function sayNumber(n, spanish) {
  if (!works()) return;
  api.cancel();
  api.speak(line(NUMBERS[n][0], 'en-US'));
  if (spanish) api.speak(line(NUMBERS[n][1], 'es-ES'));
}
