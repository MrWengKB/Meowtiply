/* Meowtiply — sound effects synthesised with Web Audio, and bilingual voiceover via Web Speech */
(function () {
  'use strict';

  let ctx = null;
  let enabled = () => true;

  function ac() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, start, dur, opts) {
    const o = Object.assign({ type: 'sine', gain: 0.18, endFreq: null, attack: 0.01 }, opts || {});
    const c = ac(); if (!c) return;
    const t0 = c.currentTime + start;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = o.type;
    osc.frequency.setValueAtTime(freq, t0);
    if (o.endFreq) osc.frequency.exponentialRampToValueAtTime(o.endFreq, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(o.gain, t0 + o.attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  const SFX = {
    tap() { tone(660, 0, 0.06, { type: 'triangle', gain: 0.08 }); },
    chime() {
      tone(784, 0, 0.35, { gain: 0.16 });
      tone(1047, 0.09, 0.4, { gain: 0.14 });
      tone(1319, 0.18, 0.55, { gain: 0.12 });
    },
    boing() {
      const c = ac(); if (!c) return;
      const t0 = c.currentTime;
      const osc = c.createOscillator();
      const lfo = c.createOscillator();
      const lfoGain = c.createGain();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, t0);
      osc.frequency.exponentialRampToValueAtTime(140, t0 + 0.45);
      lfo.frequency.value = 18;
      lfoGain.gain.value = 25;
      lfo.connect(lfoGain).connect(osc.frequency);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.2, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.5);
      osc.connect(g).connect(c.destination);
      osc.start(t0); lfo.start(t0);
      osc.stop(t0 + 0.55); lfo.stop(t0 + 0.55);
    },
    meow() {
      const c = ac(); if (!c) return;
      const t0 = c.currentTime;
      const osc = c.createOscillator();
      const f1 = c.createBiquadFilter();
      const g = c.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, t0);
      osc.frequency.linearRampToValueAtTime(780, t0 + 0.18);
      osc.frequency.linearRampToValueAtTime(560, t0 + 0.6);
      f1.type = 'bandpass';
      f1.Q.value = 6;
      f1.frequency.setValueAtTime(700, t0);
      f1.frequency.linearRampToValueAtTime(1800, t0 + 0.2);
      f1.frequency.linearRampToValueAtTime(900, t0 + 0.6);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.06);
      g.gain.setValueAtTime(0.3, t0 + 0.4);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.65);
      osc.connect(f1).connect(g).connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + 0.7);
    },
    pop() { tone(500, 0, 0.12, { type: 'sine', gain: 0.12, endFreq: 900 }); },
    flip() { tone(300, 0, 0.35, { type: 'triangle', gain: 0.1, endFreq: 900 }); },
    fanfare() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.3, { type: 'triangle', gain: 0.14 }));
      tone(1047, 0.5, 0.7, { type: 'sine', gain: 0.14 });
      tone(1319, 0.5, 0.7, { type: 'sine', gain: 0.1 });
    }
  };

  function play(name) {
    if (!enabled()) return;
    try { SFX[name] && SFX[name](); } catch (e) { /* audio unavailable */ }
  }

  /* ---------- Voiceover ---------- */
  const synth = window.speechSynthesis;
  let voices = [];
  function loadVoices() { voices = synth ? synth.getVoices() : []; }
  if (synth) {
    loadVoices();
    synth.addEventListener && synth.addEventListener('voiceschanged', loadVoices);
  }

  function pickVoice(prefixes) {
    for (const p of prefixes) {
      const v = voices.find((x) => x.lang && x.lang.replace('_', '-').toLowerCase().startsWith(p));
      if (v) return v;
    }
    return null;
  }

  function utter(text, lang) {
    const u = new SpeechSynthesisUtterance(text);
    if (lang === 'zh') {
      u.lang = 'zh-CN';
      u.voice = pickVoice(['zh-cn', 'cmn', 'zh-sg', 'zh']);
      u.rate = 0.8;
    } else {
      u.lang = 'en-GB';
      u.voice = pickVoice(['en-sg', 'en-gb', 'en-au', 'en']);
      u.rate = 0.9;
    }
    u.pitch = 1.15;
    return u;
  }

  /* fact: { enChant, zhChant }; lang: 'en' | 'zh' | 'both' */
  function speakFact(fact, lang) {
    if (!synth) return false;
    synth.cancel();
    if (lang === 'en' || lang === 'both' || !fact.zhChant) synth.speak(utter(fact.enChant, 'en'));
    if ((lang === 'zh' || lang === 'both') && fact.zhChant) synth.speak(utter(fact.zhChant, 'zh'));
    return true;
  }

  function stopSpeech() { if (synth) synth.cancel(); }

  window.MAudio = {
    play,
    speakFact,
    stopSpeech,
    hasSpeech: !!synth,
    setEnabledGetter(fn) { enabled = fn; },
    unlock() { ac(); }
  };
})();
