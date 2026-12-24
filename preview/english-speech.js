// Shared Web Speech API controller for English listening questions.
export function createEnglishSpeech({
  synthesis = globalThis.speechSynthesis,
  Utterance = globalThis.SpeechSynthesisUtterance,
  schedule = globalThis.setTimeout.bind(globalThis),
  unschedule = globalThis.clearTimeout.bind(globalThis),
  notify = () => {},
  rate = 0.8,
  pauseMs = 500,
} = {}) {
  let generation = 0, timer = null, current = null;
  const report = (state) => notify(state);
  function clearTimer() {
    if (timer !== null) { unschedule(timer); timer = null; }
  }
  function stop() {
    generation++;
    clearTimer();
    current = null;
    try { synthesis?.cancel(); } catch {}
  }
  function play(script) {
    stop();
    const token = generation;
    if (!synthesis || typeof Utterance !== 'function') {
      report('unavailable'); return false;
    }
    const parts = (String(script ?? '').match(/[^?!.]+[?!.]*/g) ?? []).map(part => part.trim()).filter(Boolean);
    if (!parts.length) { report('unavailable'); return false; }
    const fail = (state = 'error') => {
      if (token !== generation) return;
      stop(); report(state);
    };
    function next(index) {
      if (token !== generation) return;
      clearTimer();
      if (index === parts.length) { current = null; report('ended'); return; }
      try {
        const voices = synthesis.getVoices?.() ?? [];
        const english = voices.filter(v => /^en(?:[-_]|$)/i.test(v.lang));
        if (voices.length && !english.length) { fail('unavailable'); return; }
        const voice = english.find(v => /^en[-_]us$/i.test(v.lang) && v.localService)
          ?? english.find(v => /^en[-_]us$/i.test(v.lang))
          ?? english.find(v => v.localService)
          ?? english[0];
        const utterance = new Utterance(parts[index]);
        current = utterance;
        utterance.lang = 'en-US';
        utterance.rate = rate;
        utterance.volume = 1;
        if (voice) utterance.voice = voice;
        const isCurrent = () => generation === token && current === utterance;
        utterance.onstart = () => {
          if (!isCurrent()) return;
          clearTimer(); report('playing');
          timer = schedule(() => fail(), 20000);
        };
        utterance.onerror = (e) => {
          if (!isCurrent()) return;
          fail(['language-unavailable', 'voice-unavailable'].includes(e?.error) ? 'unavailable' : 'error');
        };
        utterance.onend = () => {
          if (!isCurrent()) return;
          clearTimer(); current = null;
          if (index + 1 === parts.length) { report('ended'); return; }
          timer = schedule(() => next(index + 1), pauseMs);
        };
        report('pending');
        timer = schedule(() => fail(), 4500);
        synthesis.resume?.();
        synthesis.speak(utterance);
      } catch { fail(); }
    }
    next(0);
    return true;
  }
  return {play, stop};
}
