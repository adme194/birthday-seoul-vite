let audioCtx = null;
let enabled = true;

const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

function ensureContext() {
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContext();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

export function toggleSound() {
  enabled = !enabled;
  return enabled;
}

export function playSoftNote(freq, { duration = 1.6, volume = 0.11, delay = 0 } = {}) {
  if (!enabled) return;
  const ctx = ensureContext();
  const start = ctx.currentTime + delay;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1350, start);
  filter.Q.value = 0.7;

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.0001, start);
  masterGain.gain.linearRampToValueAtTime(volume, start + 0.035);
  masterGain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  const oscMain = ctx.createOscillator();
  oscMain.type = 'sine';
  oscMain.frequency.setValueAtTime(freq, start);

  const oscOver = ctx.createOscillator();
  oscOver.type = 'sine';
  oscOver.frequency.setValueAtTime(freq * 2, start);

  const overGain = ctx.createGain();
  overGain.gain.value = 0.14;

  oscMain.connect(filter);
  oscOver.connect(overGain);
  overGain.connect(filter);
  filter.connect(masterGain);
  masterGain.connect(ctx.destination);

  oscMain.start(start);
  oscOver.start(start);
  oscMain.stop(start + duration + 0.05);
  oscOver.stop(start + duration + 0.05);
}

export function playOpeningChord() {
  const chord = [261.63, 329.63, 392.0, 493.88, 587.33];
  chord.forEach((freq, i) => {
    playSoftNote(freq, { duration: 2.2, volume: 0.08, delay: i * 0.12 });
  });
}

export function playCandleChime(index = 0) {
  const freq = PENTATONIC[(index + 3) % PENTATONIC.length];
  playSoftNote(freq, { duration: 1.5, volume: 0.09, delay: 0 });
  playSoftNote(freq * 1.5, { duration: 1.2, volume: 0.035, delay: 0.08 });
}

export function playCardFlip(step = 0) {
  const freq = PENTATONIC[step % PENTATONIC.length];
  playSoftNote(freq, { duration: 0.9, volume: 0.085 });
}

export function playPairMatched() {
  playSoftNote(329.63, { duration: 1.6, volume: 0.085, delay: 0 });
  playSoftNote(392.0, { duration: 1.6, volume: 0.085, delay: 0.1 });
  playSoftNote(523.25, { duration: 1.9, volume: 0.095, delay: 0.2 });
}

export function playUnlockHarmony() {
  const notes = [261.63, 329.63, 392.0, 523.25, 659.25];
  notes.forEach((f, idx) => {
    playSoftNote(f, { duration: 2.4, volume: 0.09, delay: idx * 0.14 });
  });
}

export function playMusicBoxBirthday() {
  if (!enabled) return;

  const score = [
    [261.63, 0.38, 130.81], [261.63, 0.26, null], [293.66, 0.62, 196.0], [261.63, 0.62, null], [349.23, 0.62, 174.61], [329.63, 1.1, 130.81],
    [261.63, 0.38, 130.81], [261.63, 0.26, null], [293.66, 0.62, 196.0], [261.63, 0.62, null], [392.0, 0.62, 196.0], [349.23, 1.1, 174.61],
    [261.63, 0.38, 130.81], [261.63, 0.26, null], [523.25, 0.62, 130.81], [440.0, 0.62, 174.61], [349.23, 0.62, null], [329.63, 0.62, 130.81], [293.66, 1.0, 196.0],
    [466.16, 0.38, 174.61], [466.16, 0.26, null], [440.0, 0.62, 174.61], [349.23, 0.62, 130.81], [392.0, 0.62, 196.0], [349.23, 1.4, 174.61]
  ];

  let cursor = 0.08;
  score.forEach(([melody, dur, bass]) => {
    playSoftNote(melody, { duration: Math.max(1.2, dur * 1.8), volume: 0.1, delay: cursor });
    if (bass) {
      playSoftNote(bass, { duration: 1.9, volume: 0.055, delay: cursor });
    }
    cursor += dur;
  });
}