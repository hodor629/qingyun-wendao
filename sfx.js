// 轻量程序化音效：不依赖任何音频文件，全部用 WebAudio 合成。
// 首次需要用户手势才能启动 AudioContext，因此每个音效都会尝试 resume。
(() => {
  const KEY = 'qingyun-sfx';
  let ctx = null, on = true;
  try { on = localStorage.getItem(KEY) !== 'off' } catch { }

  function audio() {
    if (!on) return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) { try { ctx = new AC() } catch { return null } }
    if (ctx.state === 'suspended') ctx.resume().catch(() => { });
    return ctx;
  }

  function tone(f, d, opt = {}) {
    const a = audio(); if (!a) return;
    const { to, type = 'sine', vol = .06, delay = 0 } = opt;
    const t = a.currentTime + delay;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + .015);
    g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(a.destination);
    o.start(t); o.stop(t + d + .05);
  }

  function noise(d, vol, delay = 0) {
    const a = audio(); if (!a) return;
    const t = a.currentTime + delay;
    const buf = a.createBuffer(1, Math.ceil(a.sampleRate * d), a.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = a.createBufferSource(); src.buffer = buf;
    const g = a.createGain(); g.gain.value = vol;
    const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900;
    src.connect(f); f.connect(g); g.connect(a.destination);
    src.start(t);
  }

  const SFX = {
    get on() { return on },
    toggle() {
      on = !on;
      try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch { }
      if (on) SFX.ui();
      return on;
    },
    ui() { tone(520, .06, { vol: .03, type: 'triangle' }) },
    hit() { noise(.09, .05); tone(240, .12, { to: 120, type: 'triangle', vol: .07 }) },
    skill() { noise(.12, .05); tone(420, .2, { to: 180, type: 'sawtooth', vol: .05 }) },
    hurt() { tone(150, .22, { to: 70, type: 'sawtooth', vol: .07 }) },
    guard() { tone(300, .1, { type: 'square', vol: .04 }); tone(620, .12, { type: 'square', vol: .03, delay: .02 }) },
    heal() { tone(430, .3, { to: 720, vol: .04 }); tone(720, .25, { to: 900, vol: .03, delay: .12 }) },
    win() { [0, .1, .2].forEach((dlt, i) => tone([660, 880, 1100][i], .28, { vol: .045, delay: dlt })) },
    lose() { tone(330, .45, { to: 110, type: 'triangle', vol: .05 }) },
    rise() { tone(300, .5, { to: 880, vol: .05 }); tone(660, .5, { to: 1320, vol: .035, delay: .18 }) },
    coin() { tone(980, .1, { vol: .04, type: 'triangle' }); tone(1320, .12, { vol: .03, type: 'triangle', delay: .05 }) },
    bite() { tone(760, .08, { vol: .035 }); tone(980, .1, { vol: .03, delay: .06 }) },
    deny() { tone(180, .18, { to: 120, type: 'square', vol: .04 }) }
  };

  const buzz = ms => {
    try {
      if (!navigator.vibrate) return;
      if (navigator.userActivation && !navigator.userActivation.isActive) return;
      navigator.vibrate(ms)
    } catch { }
  };
  SFX.buzz = buzz;
  window.SFX = SFX;
  // 真实手势后再启动音频，避免浏览器自动播放策略拦截
  ['pointerdown', 'touchstart', 'keydown'].forEach(ev => window.addEventListener(ev, () => { try { const a = audio(); if (a && a.state === 'suspended') a.resume() } catch { } }, true));
})();
