import './style.css';
import {
  toggleSound,
  playOpeningChord,
  playCandleChime,
  playCardFlip,
  playPairMatched,
  playUnlockHarmony,
  playMusicBoxBirthday
} from './audio.js';

/* ============================================================================
   KONFIGURASI UTAMA — EDIT NAMA, FOTO, TANGGAL, DAN SURAT DI SINI
============================================================================ */
const CONFIG = {
  recipientName: 'Kamu',
  cakeText: 'HBD 22',
  cakePhotoCaption: '22nd · Dec 1',
  candleCount: 5,
  letterDate: '1 Desember 2026',
  senderSignature: '— Dari seseorang yang selalu mendoakanmu',

  // Path mengarah ke folder public/images/ (tanpa menulis kata "public")
  photos: {
    hero: '/images/hero.jpg',
    cakeTop: '/images/cake-top.jpg'
  },

  letterContent:
    'Selamat ulang tahun yang ke-22.\n\n' +
    'Di antara hari-hari yang sibuk dan kadang melelahkan, semoga malam ini terasa sedikit lebih pelan dan hangat untukmu. Terima kasih sudah bertahan, bertumbuh, dan melewati begitu banyak hal sejauh ini.\n\n' +
    'Semoga di usia yang baru, langkahmu selalu dilapangkan, pikiranmu lebih tenang, dan hal-hal baik yang diam-diam kamu harapkan datang satu per satu di waktu yang tepat.\n\n' +
    'Jangan lupa jaga kesehatan dan istirahat yang cukup, ya.',

  memoryPairs: [
    { id: 'moon', symbol: '🌙', kr: '달빛', label: 'Cahaya Malam', whisper: 'Semoga malam-malammu selalu tenang dan penuh istirahat yang cukup.' },
    { id: 'coffee', symbol: '☕', kr: '카페', label: 'Kopi Hangat', whisper: 'Semoga selalu ada jeda hangat di tengah hari-hari yang padat.' },
    { id: 'wish', symbol: '🕯️', kr: '소원', label: 'Harapan', whisper: 'Satu per satu doa yang kamu simpan, semoga segera menemukan jalannya.' },
    { id: 'bloom', symbol: '✨', kr: '빛남', label: 'Bersinar', whisper: 'Tetap jadi versi terbaik dirimu dengan ritmemu sendiri.' }
  ]
};

const state = {
  stage: 1,
  candlesDone: false,
  letterUnlocked: false,
  letterOpened: false,
  micStream: null
};

const toastEl = document.getElementById('toast');
let toastTimer = null;

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}

/* ================= SETUP FOTO DENGAN FALLBACK AMAN ================= */
function bindPhoto(imgId, fallbackId, src) {
  const imgEl = document.getElementById(imgId);
  const fallbackEl = document.getElementById(fallbackId);

  imgEl.addEventListener('error', () => {
    imgEl.classList.add('hidden');
    fallbackEl.classList.remove('hidden');
  });

  imgEl.addEventListener('load', () => {
    imgEl.classList.remove('hidden');
    fallbackEl.classList.add('hidden');
  });

  imgEl.src = src;
}

bindPhoto('hero-photo', 'hero-photo-fallback', CONFIG.photos.hero);
bindPhoto('cake-photo', 'cake-photo-fallback', CONFIG.photos.cakeTop);

/* ================= INJEKSI TEKS KONFIGURASI ================= */
document.getElementById('cake-greeting').textContent = `Selamat Ulang Tahun, ${CONFIG.recipientName}`;
document.getElementById('cake-lettering').textContent = CONFIG.cakeText;
document.getElementById('cake-photo-caption').textContent = CONFIG.cakePhotoCaption;
document.getElementById('letter-date').textContent = CONFIG.letterDate;
document.getElementById('letter-sender').textContent = CONFIG.senderSignature;

function goToStage(num) {
  if (num === 4 && !state.letterUnlocked) {
    showToast('Selesaikan mini game terlebih dahulu untuk membuka surat.');
    return;
  }

  state.stage = num;
  document.querySelectorAll('.scene').forEach((sec) => sec.classList.remove('active'));
  document.getElementById(`scene-${num}`).classList.add('active');

  document.querySelectorAll('.dot').forEach((dot) => {
    const dotStage = Number(dot.dataset.stage);
    dot.classList.toggle('active', dotStage === num);
    if (dotStage === 4) {
      dot.classList.toggle('locked', !state.letterUnlocked);
      dot.title = state.letterUnlocked ? 'Surat' : 'Surat (Terkunci)';
    }
  });

  if (num !== 2) stopMic();
}

document.getElementById('btn-sound').addEventListener('click', (e) => {
  const on = toggleSound();
  e.target.textContent = on ? '♪ Musik Lembut: ON' : '♪ Musik Lembut: OFF';
});

document.querySelectorAll('.dot').forEach((dot) => {
  dot.addEventListener('click', () => goToStage(Number(dot.dataset.stage)));
});

/* ================= LANGIT MALAM & LENTERA ================= */
const skyCanvas = document.getElementById('sky-canvas');
const skyCtx = skyCanvas.getContext('2d');
let stars = [];
let lanterns = [];

function resizeSky() {
  skyCanvas.width = window.innerWidth;
  skyCanvas.height = window.innerHeight;
  createStars();
}

function createStars() {
  const count = Math.floor((skyCanvas.width * skyCanvas.height) / 11000);
  stars = Array.from({ length: count }, () => ({
    x: Math.random() * skyCanvas.width,
    y: Math.random() * skyCanvas.height,
    r: 0.6 + Math.random() * 1.4,
    phase: Math.random() * Math.PI * 2,
    speed: 0.008 + Math.random() * 0.015
  }));
}

function releaseLantern(label = '', startX = null) {
  lanterns.push({
    x: startX ?? skyCanvas.width * (0.15 + Math.random() * 0.7),
    y: skyCanvas.height + 40,
    vy: 0.55 + Math.random() * 0.45,
    swayAmp: 0.35 + Math.random() * 0.45,
    swayPhase: Math.random() * Math.PI * 2,
    size: 18 + Math.random() * 10,
    label
  });
}

function animateSky() {
  skyCtx.clearRect(0, 0, skyCanvas.width, skyCanvas.height);

  for (const s of stars) {
    s.phase += s.speed;
    const opacity = 0.25 + (Math.sin(s.phase) + 1) * 0.35;
    skyCtx.fillStyle = `rgba(241, 245, 249, ${opacity.toFixed(2)})`;
    skyCtx.beginPath();
    skyCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    skyCtx.fill();
  }

  for (let i = lanterns.length - 1; i >= 0; i--) {
    const l = lanterns[i];
    l.y -= l.vy;
    l.swayPhase += 0.015;
    l.x += Math.sin(l.swayPhase) * l.swayAmp;

    if (l.y < -80) {
      lanterns.splice(i, 1);
      continue;
    }

    skyCtx.save();
    skyCtx.translate(l.x, l.y);

    const glow = skyCtx.createRadialGradient(0, 0, 2, 0, 0, l.size * 2.2);
    glow.addColorStop(0, 'rgba(253, 224, 71, 0.38)');
    glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    skyCtx.fillStyle = glow;
    skyCtx.beginPath();
    skyCtx.arc(0, 0, l.size * 2.2, 0, Math.PI * 2);
    skyCtx.fill();

    const w = l.size * 0.85;
    const h = l.size * 1.15;
    const bodyGrad = skyCtx.createLinearGradient(0, -h / 2, 0, h / 2);
    bodyGrad.addColorStop(0, '#fde68a');
    bodyGrad.addColorStop(1, '#f59e0b');
    skyCtx.fillStyle = bodyGrad;
    skyCtx.beginPath();
    skyCtx.roundRect(-w / 2, -h / 2, w, h, 5);
    skyCtx.fill();

    if (l.label) {
      skyCtx.font = '400 12px "Gowun Batang", serif';
      skyCtx.fillStyle = 'rgba(244, 228, 188, 0.85)';
      skyCtx.textAlign = 'center';
      skyCtx.fillText(l.label, 0, h / 2 + 18);
    }

    skyCtx.restore();
  }

  requestAnimationFrame(animateSky);
}

window.addEventListener('resize', resizeSky);
resizeSky();
animateSky();

/* ================= TAHAP 1: PEMBUKAAN ================= */
document.getElementById('btn-start').addEventListener('click', () => {
  playOpeningChord();
  releaseLantern('', skyCanvas.width * 0.22);
  releaseLantern('', skyCanvas.width * 0.78);
  goToStage(2);
});

/* ================= TAHAP 2: KUE & LILIN ================= */
const candlesGroup = document.getElementById('candles-group');
const candleStatus = document.getElementById('candle-status');
const btnToGame = document.getElementById('btn-to-game');
let isSwiping = false;

window.addEventListener('pointerdown', () => (isSwiping = true));
window.addEventListener('pointerup', () => (isSwiping = false));

function initCandles() {
  candlesGroup.innerHTML = '';
  for (let i = 0; i < CONFIG.candleCount; i++) {
    const candle = document.createElement('div');
    candle.className = 'candle';
    candle.dataset.idx = i;
    candle.innerHTML = '<div class="wick"></div><div class="flame"></div><div class="smoke"></div>';
    candle.addEventListener('click', () => extinguish(candle));
    candle.addEventListener('pointerenter', () => {
      if (isSwiping) extinguish(candle);
    });
    candlesGroup.appendChild(candle);
  }
  updateCandles();
}

function extinguish(el) {
  if (el.classList.contains('out')) return;
  el.classList.add('out');
  playCandleChime(Number(el.dataset.idx));
  updateCandles();
}

function updateCandles() {
  const remaining = candlesGroup.querySelectorAll('.candle:not(.out)').length;
  if (remaining > 0) {
    candleStatus.textContent = `${remaining} lilin masih menyala`;
  } else if (!state.candlesDone) {
    state.candlesDone = true;
    stopMic();
    candleStatus.textContent = 'Semua lilin padam. Semoga harapanmu terkabul.';
    btnToGame.classList.remove('hidden');
    playMusicBoxBirthday();

    for (let i = 0; i < 5; i++) {
      setTimeout(() => releaseLantern(), i * 550);
    }
  }
}

function stopMic() {
  if (state.micStream) {
    state.micStream.getTracks().forEach((t) => t.stop());
    state.micStream = null;
  }
}

document.getElementById('btn-blow-soft').addEventListener('click', () => {
  const lit = [...candlesGroup.querySelectorAll('.candle:not(.out)')];
  lit.forEach((c, i) => setTimeout(() => extinguish(c), i * 220));
});

document.getElementById('btn-mic').addEventListener('click', async () => {
  if (!navigator.mediaDevices?.getUserMedia) {
    showToast('Browser tidak mendukung mikrofon. Sentuh lilin secara manual.');
    return;
  }
  try {
    state.micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const micCtx = new AudioContext();
    const src = micCtx.createMediaStreamSource(state.micStream);
    const analyser = micCtx.createAnalyser();
    analyser.fftSize = 256;
    src.connect(analyser);

    const data = new Uint8Array(analyser.frequencyBinCount);
    candleStatus.textContent = 'Mikrofon aktif — tiup perlahan ke arah mikrofon...';

    let lastTrigger = 0;
    function monitor() {
      if (!state.micStream || state.candlesDone) return;
      analyser.getByteFrequencyData(data);
      const level = data.reduce((sum, v) => sum + v, 0) / data.length;

      if (level > 45 && Date.now() - lastTrigger > 320) {
        const lit = candlesGroup.querySelectorAll('.candle:not(.out)');
        if (lit.length > 0) {
          extinguish(lit[0]);
          lastTrigger = Date.now();
        }
      }
      requestAnimationFrame(monitor);
    }
    monitor();
  } catch {
    showToast('Izin mikrofon ditolak atau belum dibuka lewat localhost/HTTPS.');
  }
});

btnToGame.addEventListener('click', () => goToStage(3));
initCandles();

/* ================= TAHAP 3: MINI GAME ================= */
const memoryGrid = document.getElementById('memory-grid');
const gameProgress = document.getElementById('game-progress');
const gameMoves = document.getElementById('game-moves');
const memoryWhisper = document.getElementById('memory-whisper');
const btnToLetter = document.getElementById('btn-to-letter');

let flippedCards = [];
let matchedPairs = 0;
let movesCount = 0;
let boardLocked = false;

function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function initMemoryGame() {
  const deck = shuffle([...CONFIG.memoryPairs, ...CONFIG.memoryPairs]);
  memoryGrid.innerHTML = '';

  deck.forEach((item, index) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'memory-card';
    card.dataset.pairId = item.id;
    card.dataset.whisper = item.whisper;
    card.innerHTML = `
      <div class="memory-card-inner">
        <div class="card-face card-front">✦</div>
        <div class="card-face card-back">
          <span class="card-symbol">${item.symbol}</span>
          <span class="card-kr">${item.kr}</span>
          <span class="card-id">${item.label}</span>
        </div>
      </div>
    `;
    card.addEventListener('click', () => handleCardClick(card, index));
    memoryGrid.appendChild(card);
  });
}

function handleCardClick(card, index) {
  if (boardLocked || card.classList.contains('flipped') || card.classList.contains('matched')) {
    return;
  }

  card.classList.add('flipped');
  playCardFlip(index);
  flippedCards.push(card);

  if (flippedCards.length === 2) {
    movesCount++;
    gameMoves.textContent = `Langkah: ${movesCount}`;
    boardLocked = true;

    const [first, second] = flippedCards;
    const isMatch = first.dataset.pairId === second.dataset.pairId;

    if (isMatch) {
      setTimeout(() => {
        first.classList.add('matched');
        second.classList.add('matched');
        matchedPairs++;
        gameProgress.textContent = `${matchedPairs} / ${CONFIG.memoryPairs.length} Pasang Ditemukan`;
        memoryWhisper.textContent = `“${first.dataset.whisper}”`;
        playPairMatched();
        releaseLantern();

        flippedCards = [];
        boardLocked = false;

        if (matchedPairs === CONFIG.memoryPairs.length) {
          unlockLetterStage();
        }
      }, 360);
    } else {
      setTimeout(() => {
        first.classList.remove('flipped');
        second.classList.remove('flipped');
        flippedCards = [];
        boardLocked = false;
      }, 850);
    }
  }
}

function unlockLetterStage() {
  state.letterUnlocked = true;
  setTimeout(() => {
    playUnlockHarmony();
    btnToLetter.classList.remove('hidden');
    showToast('Semua kenangan cocok — segel surat telah terbuka.');

    const letterDot = document.querySelector('.dot[data-stage="4"]');
    letterDot.classList.remove('locked');
    letterDot.title = 'Surat';
  }, 450);
}

btnToLetter.addEventListener('click', () => goToStage(4));
initMemoryGame();

/* ================= TAHAP 4: SURAT & LENTERA ================= */
const envelopeStage = document.getElementById('envelope-stage');
const letterSheet = document.getElementById('letter-sheet');
const letterBody = document.getElementById('letter-body');
const lanternBox = document.getElementById('lantern-box');

document.getElementById('btn-open-envelope').addEventListener('click', () => {
  if (state.letterOpened) return;
  state.letterOpened = true;
  envelopeStage.classList.add('hidden');
  letterSheet.classList.remove('hidden');
  lanternBox.classList.remove('hidden');
  playOpeningChord();

  const text = CONFIG.letterContent;
  let i = 0;
  function typeSlowly() {
    if (i <= text.length) {
      letterBody.textContent = text.slice(0, i);
      i++;
      setTimeout(typeSlowly, 24);
    }
  }
  typeSlowly();
});

document.getElementById('lantern-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = document.getElementById('wish-input');
  const wish = input.value.trim() || 'Semoga bahagia selalu';
  releaseLantern(wish);
  playCandleChime(Math.floor(Math.random() * 6));
  input.value = '';
  showToast('Lentera harapanmu sudah melayang ke langit.');
});

document.getElementById('btn-replay-melody').addEventListener('click', () => {
  playMusicBoxBirthday();
  releaseLantern();
});