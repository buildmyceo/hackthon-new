/**
 * Utility for speech synthesis (Text-to-Speech) trigger in Indian languages.
 */

export function speakText(
  text: string, 
  languageCode: string, 
  messageId: string, 
  onStart: (id: string | null) => void, 
  onEnd: () => void
) {
  if (!window.speechSynthesis) {
    console.warn('SpeechSynthesis is not supported in this browser.');
    return;
  }

  // Cancel any prior speech
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = languageCode;

  // Configure voices matching the language code prefix
  const voices = window.speechSynthesis.getVoices();
  const voice = voices.find(v => v.lang.startsWith(languageCode.split('-')[0]));
  if (voice) {
    utterance.voice = voice;
  }

  utterance.onstart = () => {
    onStart(messageId);
  };

  utterance.onend = () => {
    onEnd();
  };

  utterance.onerror = (e) => {
    console.error('Text-to-Speech playback failure:', e);
    onEnd();
  };

  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking() {
  if (window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}
