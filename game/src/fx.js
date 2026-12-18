// Motion and sound: floating numbers, little bursts of light, the screen shake of a heavy blow,
// and a tiny synthesised sound board. Nothing here touches the rules; the session feeds it events
// and it makes them felt. All of it is drawn in the playfield's coordinates.

/** A short-lived mote of light. */
function mote(x, y, vx, vy, life, color, size) {
  return { x, y, vx, vy, life, maxLife: life, color, size };
}

export function createEffects() {
  const motes = [];
  const floaters = [];
  let shake = 0;
  let flash = 0;
  let muted = false;
  let audio = null;

  function ensureAudio() {
    if (audio === null && typeof window !== 'undefined') {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (Ctor) audio = new Ctor();
    }
    if (audio !== null && audio.state === 'suspended') audio.resume().catch(() => {});
    return audio;
  }

  function envelope(node, start, peak, attack, hold, release) {
    const gain = node.gain;
    gain.setValueAtTime(0.0001, start);
    gain.exponentialRampToValueAtTime(peak, start + attack);
    gain.setValueAtTime(peak, start + attack + hold);
    gain.exponentialRampToValueAtTime(0.0001, start + attack + hold + release);
  }

  function tone(frequency, seconds, type, peak, slide, delay = 0) {
    const ctx = ensureAudio();
    if (ctx === null || muted) return;
    const at = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, at);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, frequency * slide), at + seconds);
    envelope(gain, at, peak, 0.01, seconds * 0.4, seconds * 0.6);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + seconds + 0.05);
  }

  function noise(seconds, peak, lowpass) {
    const ctx = ensureAudio();
    if (ctx === null || muted) return;
    const at = ctx.currentTime;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    envelope(gain, at, peak, 0.005, seconds * 0.2, seconds * 0.8);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(at);
  }

  /** One named sound, from the board of the duel. */
  function sound(name) {
    if (muted) return;
    switch (name) {
      case 'click': tone(660, 0.06, 'triangle', 0.05); break;
      case 'play': tone(392, 0.16, 'triangle', 0.08, 1.5); tone(523, 0.12, 'sine', 0.05, 1.2, 0.04); break;
      case 'cast': tone(523, 0.3, 'sine', 0.07, 2); tone(784, 0.34, 'sine', 0.04, 1.5, 0.05); break;
      case 'hit': noise(0.16, 0.16, 900); tone(110, 0.12, 'square', 0.05, 0.6); break;
      case 'heal': tone(523, 0.22, 'sine', 0.06, 1.25); tone(784, 0.26, 'sine', 0.04, 1.2, 0.08); break;
      case 'death': noise(0.3, 0.1, 400); tone(196, 0.34, 'triangle', 0.05, 0.5); break;
      case 'draw': tone(880, 0.05, 'triangle', 0.03); break;
      case 'turn': tone(330, 0.4, 'sine', 0.05, 1.1); break;
      case 'win': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, 'triangle', 0.07, 1, i * 0.12)); break;
      case 'lose': [392, 330, 262, 196].forEach((f, i) => tone(f, 0.6, 'sine', 0.06, 0.98, i * 0.16)); break;
      default: break;
    }
  }

  function floater(x, y, textValue, color) {
    floaters.push({ x, y, text: textValue, color, life: 1.1, maxLife: 1.1 });
  }

  function burst(x, y, color, count = 10, speed = 120) {
    for (let index = 0; index < count; index += 1) {
      const angle = Math.random() * Math.PI * 2;
      const pace = speed * (0.4 + Math.random() * 0.8);
      motes.push(mote(x, y, Math.cos(angle) * pace, Math.sin(angle) * pace - 30, 0.5 + Math.random() * 0.5, color, 1.5 + Math.random() * 2.5));
    }
  }

  function kick(force) {
    shake = Math.max(shake, force);
  }

  function update(dt) {
    for (let index = motes.length - 1; index >= 0; index -= 1) {
      const m = motes[index];
      m.life -= dt;
      if (m.life <= 0) {
        motes.splice(index, 1);
        continue;
      }
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.vy += 90 * dt;
      m.vx *= 1 - 1.5 * dt;
    }
    for (let index = floaters.length - 1; index >= 0; index -= 1) {
      const f = floaters[index];
      f.life -= dt;
      f.y -= 34 * dt;
      if (f.life <= 0) floaters.splice(index, 1);
    }
    shake = Math.max(0, shake - dt * 26);
    flash = Math.max(0, flash - dt * 2.2);
  }

  function draw(context) {
    for (const m of motes) {
      context.globalAlpha = Math.max(0, m.life / m.maxLife);
      context.fillStyle = m.color;
      context.beginPath();
      context.arc(m.x, m.y, m.size, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    for (const f of floaters) {
      context.globalAlpha = Math.min(1, f.life / (f.maxLife * 0.5));
      context.font = `700 26px Georgia, serif`;
      context.textAlign = 'center';
      context.fillStyle = f.color;
      context.fillText(f.text, f.x, f.y);
    }
    context.globalAlpha = 1;
  }

  return {
    sound,
    floater,
    burst,
    kick,
    update,
    draw,
    get shake() { return shake; },
    get flash() { return flash; },
    flashOn() { flash = 1; },
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (!muted) sound('click');
      return muted;
    },
    unlock: ensureAudio,
  };
}
