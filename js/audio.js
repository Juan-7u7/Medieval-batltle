// Retro 8-bit / 16-bit Web Audio API synthesizer (no external audio assets needed)
window.RetroAudio = (function () {
  let ctx = null;
  let enabled = true;

  function init() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  function setEnabled(val) {
    enabled = !!val;
  }

  function isEnabled() {
    return enabled;
  }

  function playTone(type, freqStart, freqEnd, duration, gainPeak = 0.12, delay = 0) {
    if (!enabled) return;
    init();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playNoise(duration, gainPeak = 0.09, filterFreq = 900) {
    if (!enabled) return;
    init();
    if (!ctx) return;

    const now = ctx.currentTime;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration);
  }

  return {
    init,
    setEnabled,
    isEnabled,

    bow() {
      playTone('triangle', 520, 180, 0.09, 0.11);
      playNoise(0.05, 0.05, 1600);
    },
    sword() {
      playNoise(0.11, 0.12, 2200);
      playTone('sawtooth', 320, 120, 0.1, 0.08);
    },
    magic() {
      playTone('sine', 640, 1180, 0.11, 0.09);
      playTone('triangle', 480, 920, 0.12, 0.07, 0.02);
    },
    fireball() {
      playNoise(0.18, 0.12, 700);
      playTone('sawtooth', 260, 90, 0.16, 0.1);
    },
    explosion() {
      playNoise(0.24, 0.16, 500);
      playTone('square', 140, 42, 0.22, 0.11);
    },
    hit() {
      playTone('square', 190, 75, 0.07, 0.1);
    },
    pickup() {
      playTone('square', 520, 520, 0.06, 0.08, 0);
      playTone('square', 780, 780, 0.09, 0.08, 0.06);
    },
    potion() {
      playTone('sine', 380, 620, 0.09, 0.09, 0);
      playTone('sine', 540, 860, 0.11, 0.09, 0.09);
    },
    chest() {
      playNoise(0.1, 0.1, 1100);
      playTone('square', 440, 660, 0.08, 0.08, 0.04);
      playTone('square', 660, 990, 0.12, 0.09, 0.11);
    },
    dash() {
      playNoise(0.1, 0.08, 1800);
      playTone('triangle', 280, 520, 0.08, 0.06);
    },
    kill() {
      playTone('square', 523, 523, 0.08, 0.09, 0);
      playTone('square', 659, 659, 0.08, 0.09, 0.08);
      playTone('square', 784, 784, 0.14, 0.1, 0.16);
    },
    victory() {
      const notes = [523, 659, 784, 1046];
      notes.forEach((n, idx) => {
        playTone('square', n, n, idx === 3 ? 0.35 : 0.12, 0.1, idx * 0.12);
      });
    },
    defeat() {
      const notes = [392, 349, 311, 261];
      notes.forEach((n, idx) => {
        playTone('sawtooth', n, n * 0.96, 0.18, 0.09, idx * 0.14);
      });
    },
    countdownTick() {
      playTone('square', 440, 440, 0.08, 0.09);
    },
    battleStart() {
      playTone('square', 523, 523, 0.1, 0.11, 0);
      playTone('square', 659, 659, 0.1, 0.11, 0.09);
      playTone('sawtooth', 784, 784, 0.3, 0.12, 0.18);
    }
  };
})();
