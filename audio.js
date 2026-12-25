// HELLDRIVE — Procedural WebAudio engine (no external assets)
window.HD = window.HD || {};
HD.audio = (function () {
  var ctx = null, master = null, noiseBuf = null;
  var layerGains = [null, null, null, null]; // drone, perc, break, overdrive
  var step = 0, nextTime = 0, timer = null;
  var intensity = 0, od = false, enabled = true;
  var BPM = 146, STEP = 60 / BPM / 4;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { enabled = false; return; }
      ctx = new AC();
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 6;
      master = ctx.createGain(); master.gain.value = 0.42;
      master.connect(comp); comp.connect(ctx.destination);
      // noise buffer
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.2, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // layers
      for (var l = 0; l < 4; l++) {
        layerGains[l] = ctx.createGain();
        layerGains[l].gain.value = l === 0 ? 0.22 : 0;
        layerGains[l].connect(master);
      }
      // drone: two detuned saws through lowpass
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180;
      lp.connect(layerGains[0]);
      [55, 55.6, 82.4].forEach(function (f) {
        var o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
        o.connect(lp); o.start();
      });
      nextTime = ctx.currentTime + 0.05;
      timer = setInterval(schedule, 30);
    } catch (e) { enabled = false; }
  }

  function osc(freq, dur, type, vol, dest, slideTo, delay) {
    if (!ctx || !enabled) return;
    var t = ctx.currentTime + (delay || 0);
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(Math.max(0.0001, vol), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, filterFreq, dest, delay) {
    if (!ctx || !enabled || !noiseBuf) return;
    var t = ctx.currentTime + (delay || 0);
    var s = ctx.createBufferSource(); s.buffer = noiseBuf;
    var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = filterFreq || 1200; f.Q.value = 0.8;
    var g = ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.0001, vol), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || master);
    s.start(t); s.stop(t + dur + 0.02);
  }
  function kick(dest, t, vol) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.13);
    g.gain.setValueAtTime(vol || 0.55, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.2);
  }
  function hat(dest, t, vol) {
    var s = ctx.createBufferSource(); s.buffer = noiseBuf;
    var f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6500;
    var g = ctx.createGain(); g.gain.setValueAtTime(vol || 0.14, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    s.connect(f); f.connect(g); g.connect(dest); s.start(t); s.stop(t + 0.06);
  }
  function snare(dest, t, vol) {
    var s = ctx.createBufferSource(); s.buffer = noiseBuf;
    var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800;
    var g = ctx.createGain(); g.gain.setValueAtTime(vol || 0.3, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    s.connect(f); f.connect(g); g.connect(dest); s.start(t); s.stop(t + 0.14);
    var o = ctx.createOscillator(), og = ctx.createGain();
    o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.08);
    og.gain.setValueAtTime(vol * 0.5, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    o.connect(og); og.connect(dest); o.start(t); o.stop(t + 0.11);
  }
  function schedule() {
    if (!ctx || !enabled) return;
    while (nextTime < ctx.currentTime + 0.12) {
      var s = step % 16;
      if (layerGains[1].gain.value > 0.01) {
        if (s === 0 || s === 8) kick(layerGains[1], nextTime, 0.45);
        if (s === 4 || s === 12) snare(layerGains[1], nextTime, 0.18);
        if (s % 2 === 0) hat(layerGains[1], nextTime, 0.06);
      }
      if (layerGains[2].gain.value > 0.01) {
        if (s === 0 || s === 6 || s === 10) kick(layerGains[2], nextTime, 0.5);
        if (s === 4 || s === 12 || s === 15) snare(layerGains[2], nextTime, 0.25);
        hat(layerGains[2], nextTime, s % 2 ? 0.09 : 0.05);
        if (s % 2 === 0) {
          var notes = [55, 55, 65.4, 55, 73.4, 55, 65.4, 49];
          var o = ctx.createOscillator(), g = ctx.createGain(), flt = ctx.createBiquadFilter();
          o.type = 'sawtooth'; o.frequency.value = notes[(s / 2) | 0];
          flt.type = 'lowpass'; flt.frequency.value = 500 + intensity * 700;
          g.gain.setValueAtTime(0.13, nextTime); g.gain.exponentialRampToValueAtTime(0.0001, nextTime + 0.13);
          o.connect(flt); flt.connect(g); g.connect(layerGains[2]);
          o.start(nextTime); o.stop(nextTime + 0.15);
        }
      }
      if (layerGains[3].gain.value > 0.01) {
        if (s % 2 === 0) kick(layerGains[3], nextTime, 0.35);
        if (s === 2 || s === 7 || s === 11 || s === 14) snare(layerGains[3], nextTime, 0.2);
        var lead = [220, 0, 261.6, 293.7, 0, 220, 329.6, 0, 220, 0, 392, 349.2, 0, 293.7, 261.6, 0];
        if (lead[s]) {
          var o2 = ctx.createOscillator(), g2 = ctx.createGain(), f2 = ctx.createBiquadFilter();
          o2.type = 'sawtooth'; o2.frequency.value = lead[s];
          f2.type = 'lowpass'; f2.frequency.value = 2400;
          g2.gain.setValueAtTime(0.1, nextTime); g2.gain.exponentialRampToValueAtTime(0.0001, nextTime + STEP * 1.6);
          o2.connect(f2); f2.connect(g2); g2.connect(layerGains[3]);
          o2.start(nextTime); o2.stop(nextTime + STEP * 1.8);
        }
      }
      nextTime += STEP; step++;
    }
  }
  function setIntensity(rankIdx, isOD) {
    if (!ctx) return;
    od = !!isOD;
    intensity = rankIdx / 6;
    var t = ctx.currentTime;
    var targets = [0.22, rankIdx >= 2 ? 0.22 : 0, rankIdx >= 4 ? 0.28 : 0, isOD ? 0.34 : 0];
    for (var i = 0; i < 4; i++)
      layerGains[i].gain.setTargetAtTime(targets[i], t, 0.35);
  }
  function sfx(name, param) {
    if (!ctx || !enabled) return;
    switch (name) {
      case 'revolver': osc(240, 0.16, 'sawtooth', 0.38, null, 60); noise(0.1, 0.32, 1400); break;
      case 'ricochet': osc(880, 0.25, 'sine', 0.2, null, 1500); osc(440, 0.2, 'triangle', 0.15); break;
      case 'shotgun': noise(0.28, 0.55, 700); osc(120, 0.22, 'sawtooth', 0.4, null, 32); break;
      case 'nail': osc(620 + Math.random() * 90, 0.045, 'square', 0.09, null, 340); break;
      case 'field': osc(180, 0.5, 'sine', 0.25, null, 520); noise(0.3, 0.15, 2400); break;
      case 'rail': osc(1200, 0.42, 'sawtooth', 0.35, null, 110); noise(0.4, 0.4, 2200); break;
      case 'explode': noise(0.45, 0.6, 380); osc(95, 0.4, 'sawtooth', 0.45, null, 28); break;
      case 'hit': osc(520, 0.05, 'square', 0.13, null, 260); break;
      case 'head': osc(1100, 0.09, 'sine', 0.22, null, 1800); break;
      case 'kill': osc(330, 0.12, 'triangle', 0.2, null, 660); noise(0.12, 0.2, 900); break;
      case 'parry': osc(1400, 0.18, 'sine', 0.3, null, 2400); osc(700, 0.2, 'square', 0.15); break;
      case 'melee': noise(0.09, 0.25, 2600); osc(210, 0.08, 'sawtooth', 0.2, null, 80); break;
      case 'jump': osc(230, 0.1, 'sine', 0.12, null, 420); break;
      case 'dash': noise(0.16, 0.25, 3200); osc(400, 0.12, 'sine', 0.12, null, 900); break;
      case 'slide': noise(0.4, 0.14, 1800); break;
      case 'grapple': osc(300, 0.12, 'square', 0.16, null, 800); break;
      case 'slam': noise(0.3, 0.45, 400); osc(80, 0.35, 'sawtooth', 0.45, null, 25); break;
      case 'rank': osc(440, 0.18, 'triangle', 0.2); osc(660, 0.22, 'triangle', 0.2, null, null, 0.08); osc(880, 0.3, 'triangle', 0.22, null, null, 0.16); break;
      case 'od': osc(110, 0.9, 'sawtooth', 0.4, null, 440); noise(0.8, 0.4, 1600); break;
      case 'hurt': osc(140, 0.22, 'sawtooth', 0.35, null, 55); noise(0.15, 0.3, 600); break;
      case 'laser': osc(900, 0.3, 'sawtooth', 0.12, null, 300); break;
      case 'spawn': osc(160, 0.5, 'square', 0.12, null, 420); break;
      case 'death': osc(220, 1.2, 'sawtooth', 0.4, null, 28); noise(0.9, 0.4, 500); break;
      case 'empty': osc(90, 0.06, 'square', 0.08); break;
    }
  }
  return { init: init, setIntensity: setIntensity, sfx: sfx, isOD: function () { return od; } };
})();
