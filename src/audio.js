// Tiny synthesized sound: no files. Rain, clock ticks, text blips, chimes, stings.
let ac, master, amb = {};
export function audioStart() { if (ac) return; ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.6; master.connect(ac.destination); }
const noiseBuf = () => { const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
function tone(f, t0, dur, type = 'sine', vol = .2, to) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0); if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur); o.connect(g).connect(master); o.start(t0); o.stop(t0 + dur + .05); }
export const sfx = {
  blip(p = 1) { if (!ac) return; const t = ac.currentTime; tone(1500 * p + Math.random() * 120, t, .022, 'square', .028); tone(380 * p, t, .035, 'triangle', .05); },
  step() { if (!ac) return; tone(90 + Math.random() * 20, ac.currentTime, .06, 'sine', .05); },
  select() { if (!ac) return; tone(880, ac.currentTime, .08, 'triangle', .07); tone(1320, ac.currentTime + .05, .1, 'triangle', .05); },
  chime() { if (!ac) return; const t = ac.currentTime; [784, 988, 1175, 1568].forEach((f, i) => tone(f, t + i * .09, 1.2, 'sine', .09)); },
  bell(n = 1) { if (!ac) return; const t = ac.currentTime; for (let i = 0; i < n; i++) { tone(392, t + i * .9, 2.5, 'sine', .12); tone(392 * 2.76, t + i * .9, 1.2, 'sine', .04); } },
  sting() { if (!ac) return; const t = ac.currentTime; tone(110, t, .7, 'sawtooth', .12, 55); tone(660, t, .35, 'square', .05, 440); tone(1760, t + .02, .5, 'sine', .08); },
  wrong() { if (!ac) return; const t = ac.currentTime; tone(220, t, .25, 'square', .07); tone(180, t + .2, .4, 'square', .07); },
  door() { if (!ac) return; const t = ac.currentTime; tone(140, t, .3, 'sine', .12, 80); },
  crash() { if (!ac) return; const t = ac.currentTime, s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = noiseBuf(); f.type = 'lowpass'; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(200, t + 1.2); g.gain.setValueAtTime(.9, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.6); s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + 1.7); tone(70, t, 1.2, 'sine', .5, 35); [1900, 2600, 3300].forEach((x, i) => tone(x, t + .05 + i * .04, .9, 'sine', .05)); },
  win() { if (!ac) return; const t = ac.currentTime; [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * .13, .8, 'triangle', .08)); },
};
export function ambience(kind) {
  if (!ac) return; for (const k in amb) { amb[k].g.gain.setTargetAtTime(0, ac.currentTime, .4); setTimeout(() => amb[k]?.stop?.(), 2000); delete amb[k]; }
  const add = (name, node, vol) => { const g = ac.createGain(); g.gain.value = 0; node.connect(g).connect(master); g.gain.setTargetAtTime(vol, ac.currentTime, .8); amb[name] = { g, stop: () => { try { node.stop(); } catch { } clearInterval(node._iv); } }; };
  if (kind.rain) { const s = ac.createBufferSource(); s.buffer = noiseBuf(); s.loop = true; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; s.connect(f); s.start(); f.stop = () => s.stop(); add('rain', f, kind.rain); }
  if (kind.tick) { const o = ac.createGain(); o._iv = setInterval(() => { const t = ac.currentTime; const x = ac.createOscillator(), g = ac.createGain(); x.frequency.value = 2400 + (Math.random() * 300); g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.0001, t + .03); x.connect(g).connect(o); x.start(t); x.stop(t + .04); }, 500); o.stop = () => clearInterval(o._iv); add('tick', o, kind.tick); }
  if (kind.hum) { const o = ac.createOscillator(), o2 = ac.createOscillator(), m = ac.createGain(); o.frequency.value = kind.hum; o2.frequency.value = kind.hum * 1.5; o.connect(m); o2.connect(m); o.start(); o2.start(); m.stop = () => { o.stop(); o2.stop(); }; add('hum', m, .025); }
  if (kind.fire) { const s = ac.createBufferSource(); s.buffer = noiseBuf(); s.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 300; s.connect(f); s.start(); f.stop = () => s.stop(); add('fire', f, kind.fire); }
}
