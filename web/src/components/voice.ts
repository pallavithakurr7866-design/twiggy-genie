'use client';

/** Browser speech recognition. The button is hidden where the browser has none. */
interface Recognition {
  lang: string;
  interimResults: boolean;
  onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onend: () => void;
  onerror: () => void;
  start(): void;
  stop(): void;
}
type Constructor = new () => Recognition;

export function speechRecognition(): Constructor | undefined {
  if (typeof window === 'undefined') return undefined;
  const scope = window as unknown as Record<string, Constructor | undefined>;
  return scope['SpeechRecognition'] ?? scope['webkitSpeechRecognition'];
}

/** Reads a reply aloud with the browser's own voice, in Hindi when it is written in Devanagari. */
export function say(text: string) {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const speech = new SpeechSynthesisUtterance(text.replaceAll('₹', 'rupees '));
  speech.lang = /[\u0900-\u097F]/.test(text) ? 'hi-IN' : 'en-IN';
  window.speechSynthesis.speak(speech);
}
