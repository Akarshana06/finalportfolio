let audioCtx = null;
let userUnlocked = false;
let unlockListenersAttached = false;

function hasActivation() {
  if (userUnlocked) return true;
  if (typeof navigator !== 'undefined' && navigator.userActivation?.hasBeenActive) {
    userUnlocked = true;
    return true;
  }
  return false;
}

function ensureContextCreated() {
  if (!audioCtx && typeof window !== 'undefined') {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  return audioCtx;
}

function attachUnlockListeners() {
  if (unlockListenersAttached || typeof window === 'undefined') return;
  unlockListenersAttached = true;

  const unlock = () => {
    userUnlocked = true;
    const ctx = ensureContextCreated();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  };

  window.addEventListener('pointerdown', unlock, { passive: true, capture: true });
  window.addEventListener('keydown', unlock, { passive: true, capture: true });
}

if (typeof window !== 'undefined') {
  attachUnlockListeners();
}

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  attachUnlockListeners();
  if (!hasActivation()) return null;

  const ctx = ensureContextCreated();
  if (!ctx) return null;
  if (ctx.state === 'suspended') {
    if (!navigator.userActivation?.isActive) return null;
    ctx.resume().catch(() => {});
  }
  return ctx;
}

// Single crisp page turn sound (parchment friction + edge flick + air flutter)
export function playPageTurnSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.38;
    const sampleRate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, Math.floor(sampleRate * dur), sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < data.length; i++) {
      const t = i / sampleRate;
      const snap = Math.exp(-t * 90);
      const flutter = Math.sin(t * 110) * Math.exp(-t * 18);
      const noise = (Math.random() * 2 - 1) * Math.exp(-t * 14);
      data[i] = snap * 0.45 + noise * 0.45 + flutter * 0.2;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + 0.08);
    filter.frequency.exponentialRampToValueAtTime(600, now + dur);
    filter.Q.value = 2.0;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
  } catch {
    // Graceful fallback
  }
}

// Realistic multi-page flipping / riffle sound (rapid fluttering pages + leather creak + settle)
export function playMultiPageRiffle() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const sampleRate = ctx.sampleRate;

    // 1. Initial Leather Cover Creak and Heavy Spine Release
    const creakDur = 0.55;
    const creakBuf = ctx.createBuffer(1, Math.floor(sampleRate * creakDur), sampleRate);
    const creakData = creakBuf.getChannelData(0);
    for (let i = 0; i < creakData.length; i++) {
      const t = i / sampleRate;
      const thud = Math.sin(t * 70) * Math.exp(-t * 7);
      const leather = (Math.random() * 2 - 1) * Math.exp(-t * 9);
      creakData[i] = (thud * 0.6 + leather * 0.4) * 0.4;
    }
    const creakSource = ctx.createBufferSource();
    creakSource.buffer = creakBuf;
    const creakFilter = ctx.createBiquadFilter();
    creakFilter.type = 'lowpass';
    creakFilter.frequency.setValueAtTime(280, now);
    creakFilter.frequency.exponentialRampToValueAtTime(140, now + creakDur);
    const creakGain = ctx.createGain();
    creakGain.gain.setValueAtTime(0.001, now);
    creakGain.gain.linearRampToValueAtTime(0.18, now + 0.04);
    creakGain.gain.exponentialRampToValueAtTime(0.0001, now + creakDur);
    creakSource.connect(creakFilter);
    creakFilter.connect(creakGain);
    creakGain.connect(ctx.destination);
    creakSource.start(now);

    // 2. Rapid Multi-Page Snaps & Flutter (7 cascading parchment leaves)
    const pageTimes = [0.16, 0.32, 0.48, 0.64, 0.79, 0.94, 1.10];
    pageTimes.forEach((tOffset, idx) => {
      const snapTime = now + tOffset;
      const flipDur = 0.16;
      const buf = ctx.createBuffer(1, Math.floor(sampleRate * flipDur), sampleRate);
      const data = buf.getChannelData(0);

      // Pitch variation for organic texture
      const pitch = 0.88 + (idx / pageTimes.length) * 0.35 + (Math.random() * 0.1 - 0.05);

      for (let i = 0; i < data.length; i++) {
        const t = i / sampleRate;
        const snap = Math.exp(-t * 95);
        const flutter = Math.sin(t * 160 * pitch) * Math.exp(-t * 26);
        const friction = (Math.random() * 2 - 1) * Math.exp(-t * 30);
        data[i] = (snap * 0.5 + friction * 0.5 + flutter * 0.25);
      }

      const snapSource = ctx.createBufferSource();
      snapSource.buffer = buf;

      // Bandpass filter to capture papery rasp
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1350 * pitch, snapTime);
      filter.frequency.exponentialRampToValueAtTime(2600 * pitch, snapTime + 0.035);
      filter.frequency.exponentialRampToValueAtTime(750 * pitch, snapTime + flipDur);
      filter.Q.value = 2.4;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, snapTime);
      gain.gain.linearRampToValueAtTime(0.24 + Math.random() * 0.06, snapTime + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, snapTime + flipDur);

      snapSource.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      snapSource.start(snapTime);
    });

    // 3. Air Rush / Breeze as multiple pages fan open
    const airDur = 1.1;
    const airBuf = ctx.createBuffer(1, Math.floor(sampleRate * airDur), sampleRate);
    const airData = airBuf.getChannelData(0);
    for (let i = 0; i < airData.length; i++) {
      const t = i / sampleRate;
      const env = Math.sin((t / airDur) * Math.PI) * Math.exp(-t * 1.5);
      airData[i] = (Math.random() * 2 - 1) * env * 0.15;
    }
    const airSource = ctx.createBufferSource();
    airSource.buffer = airBuf;
    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'lowpass';
    airFilter.frequency.setValueAtTime(650, now + 0.2);
    airFilter.frequency.exponentialRampToValueAtTime(220, now + 0.2 + airDur);
    const airGain = ctx.createGain();
    airGain.gain.setValueAtTime(0.001, now + 0.2);
    airGain.gain.linearRampToValueAtTime(0.12, now + 0.45);
    airGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2 + airDur);
    airSource.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(ctx.destination);
    airSource.start(now + 0.2);

    // 4. Soft Final Page Cushion Landing (gentle whump & paper settle)
    const settleTime = now + 1.25;
    const settleDur = 0.42;
    const sBuf = ctx.createBuffer(1, Math.floor(sampleRate * settleDur), sampleRate);
    const sData = sBuf.getChannelData(0);
    for (let i = 0; i < sData.length; i++) {
      const t = i / sampleRate;
      const cushion = Math.sin((t / settleDur) * Math.PI) * Math.exp(-t * 4.5);
      sData[i] = (Math.random() * 2 - 1) * cushion * 0.35;
    }
    const sSource = ctx.createBufferSource();
    sSource.buffer = sBuf;
    const sFilter = ctx.createBiquadFilter();
    sFilter.type = 'lowpass';
    sFilter.frequency.setValueAtTime(360, settleTime);
    sFilter.frequency.exponentialRampToValueAtTime(110, settleTime + settleDur);
    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0.001, settleTime);
    sGain.gain.linearRampToValueAtTime(0.18, settleTime + 0.05);
    sGain.gain.exponentialRampToValueAtTime(0.0001, settleTime + settleDur);
    sSource.connect(sFilter);
    sFilter.connect(sGain);
    sGain.connect(ctx.destination);
    sSource.start(settleTime);

  } catch {
    // Ignore audio error
  }
}

export function playBookOpenSound() {
  playMultiPageRiffle();
}

export function playBookCloseSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.75;
    const sampleRate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, Math.floor(sampleRate * dur), sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < data.length; i++) {
      const t = i / sampleRate;
      const thud = Math.sin(t * 80) * Math.exp(-t * 9);
      const leather = (Math.random() * 2 - 1) * Math.exp(-t * 11);
      data[i] = (thud * 0.75 + leather * 0.35) * 0.55;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(260, now);
    filter.frequency.exponentialRampToValueAtTime(65, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
  } catch {
    // Ignore audio error
  }
}

export function playSpotlightOnSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    // Soft atmospheric white light hum
    const humOsc = ctx.createOscillator();
    humOsc.type = 'sine';
    humOsc.frequency.setValueAtTime(75, ctx.currentTime);
    humOsc.frequency.exponentialRampToValueAtTime(105, ctx.currentTime + 0.6);

    const humFilter = ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.setValueAtTime(220, ctx.currentTime);

    const humGain = ctx.createGain();
    humGain.gain.setValueAtTime(0.001, ctx.currentTime);
    humGain.gain.linearRampToValueAtTime(0.04, ctx.currentTime + 0.3);
    humGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.2);

    humOsc.connect(humFilter);
    humFilter.connect(humGain);
    humGain.connect(ctx.destination);
    humOsc.start();
    humOsc.stop(ctx.currentTime + 1.3);
  } catch {
    // Ignore audio errors
  }
}

// Antique leather cover creak sound when the book starts opening
export function playCoverCreakSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.85;
    const sampleRate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, Math.floor(sampleRate * dur), sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < data.length; i++) {
      const t = i / sampleRate;
      // Resonant leather groans and spine creaks
      const creakLow = Math.sin(t * 55 + Math.sin(t * 12) * 8) * Math.exp(-t * 3.8);
      const creakMid = Math.sin(t * 140 + Math.sin(t * 24) * 6) * Math.exp(-t * 5.2);
      const friction = (Math.random() * 2 - 1) * Math.exp(-t * 6.5);
      data[i] = (creakLow * 0.45 + creakMid * 0.35 + friction * 0.2) * 0.7;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.exponentialRampToValueAtTime(110, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
  } catch {
    // Ignore audio error
  }
}

// Active page flipping audio loop state
let pageFlipTimer = null;
let pageFlipGainNode = null;

export function startPageFlippingAudio() {
  stopPageFlippingAudio();
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    // Trigger rapid individual page rustles and parchment flicks
    const triggerPageRustle = () => {
      const now = ctx.currentTime;
      const dur = 0.14 + Math.random() * 0.06;
      const sampleRate = ctx.sampleRate;
      const buffer = ctx.createBuffer(1, Math.floor(sampleRate * dur), sampleRate);
      const data = buffer.getChannelData(0);

      const pitch = 0.85 + Math.random() * 0.35;
      for (let i = 0; i < data.length; i++) {
        const t = i / sampleRate;
        const snap = Math.exp(-t * 90);
        const flutter = Math.sin(t * 140 * pitch) * Math.exp(-t * 22);
        const noise = (Math.random() * 2 - 1) * Math.exp(-t * 25);
        data[i] = snap * 0.4 + noise * 0.45 + flutter * 0.15;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1200 * pitch, now);
      filter.frequency.exponentialRampToValueAtTime(2400 * pitch, now + 0.04);
      filter.frequency.exponentialRampToValueAtTime(700 * pitch, now + dur);
      filter.Q.value = 2.2;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.18 + Math.random() * 0.05, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start(now);
    };

    // Immediately trigger one, then run at cadence ~110ms
    triggerPageRustle();
    pageFlipTimer = setInterval(triggerPageRustle, 115);
  } catch {
    // Ignore audio error
  }
}

export function stopPageFlippingAudio() {
  const wasFlipping = Boolean(pageFlipTimer);
  if (pageFlipTimer) {
    clearInterval(pageFlipTimer);
    pageFlipTimer = null;
  }
  if (!wasFlipping) return;

  // Soft page settle sound
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.35;
    const sampleRate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, Math.floor(sampleRate * dur), sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < data.length; i++) {
      const t = i / sampleRate;
      const cushion = Math.sin((t / dur) * Math.PI) * Math.exp(-t * 5.0);
      data[i] = (Math.random() * 2 - 1) * cushion * 0.25;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(380, now);
    filter.frequency.exponentialRampToValueAtTime(90, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
  } catch {
    // Ignore audio error
  }
}




// Crisp Temple-Run style crystalline coin chime when selecting a roadmap milestone
export function playCoinChime(tier = 'Gold') {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const baseFreqMap = {
      Gold: 987.77,
      Silver: 1174.66,
      Emerald: 1318.51,
      Ruby: 1479.98,
    };
    const root = baseFreqMap[tier] || 987.77;

    [root, root * 1.498].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startAt = now + idx * 0.055;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startAt);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.015, startAt + 0.18);

      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.linearRampToValueAtTime(0.11, startAt + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.34);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + 0.36);
    });
  } catch {
    // Ignore audio error
  }
}
