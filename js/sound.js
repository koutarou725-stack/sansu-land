(function () {
  window.SansuApp = window.SansuApp || {};

  let audioCtx = null;
  let soundEnabled = true;
  let voiceEnabled = false;

  const SCALE_FREQS = [
    523.25, // C5
    587.33, // D5
    659.25, // E5
    698.46, // F5
    783.99, // G5
    880.00, // A5
    987.77, // B5
    1046.50, // C6
    1174.66, // D6
    1318.51  // E6
  ];

  function getCtx() {
    if (!audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        audioCtx = new AudioCtx();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration, type = 'sine', startOffset = 0, volume = 0.18) {
    if (!soundEnabled) return;
    const ctx = getCtx();
    if (!ctx) return;

    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function unlock() {
    getCtx();
  }

  function playTap() {
    playTone(620, 0.09, 'triangle', 0, 0.14);
  }

  function playCount(countIndex) {
    const idx = Math.max(0, (countIndex - 1) % SCALE_FREQS.length);
    playTone(SCALE_FREQS[idx], 0.18, 'triangle', 0, 0.18);
  }

  function playCorrect() {
    playTone(659.25, 0.14, 'triangle', 0, 0.2);
    playTone(880.00, 0.28, 'triangle', 0.11, 0.22);
  }

  function playGentleOops() {
    playTone(280, 0.16, 'sine', 0, 0.14);
    playTone(240, 0.2, 'sine', 0.1, 0.12);
  }

  function playFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      playTone(freq, i === notes.length - 1 ? 0.45 : 0.16, 'triangle', i * 0.1, 0.2);
    });
  }

  function speak(text) {
    if (!voiceEnabled || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'ja-JP';
      utter.rate = 0.95;
      utter.pitch = 1.15;
      window.speechSynthesis.speak(utter);
    } catch (_) {
      // Ignore speech synthesis errors on restricted browsers
    }
  }

  window.SansuApp.sound = {
    unlock,
    setSoundEnabled(val) { soundEnabled = Boolean(val); },
    isSoundEnabled() { return soundEnabled; },
    setVoiceEnabled(val) {
      voiceEnabled = Boolean(val);
      if (!voiceEnabled && 'speechSynthesis' in window) {
        try { window.speechSynthesis.cancel(); } catch (_) {}
      }
    },
    isVoiceEnabled() { return voiceEnabled; },
    playTap,
    playCount,
    playCorrect,
    playGentleOops,
    playFanfare,
    speak
  };
})();
