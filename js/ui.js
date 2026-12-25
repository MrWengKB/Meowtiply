/* Meowtiply — shared state, DOM helpers, cat-item array renderer, chant cards and feedback effects */
(function () {
  'use strict';

  /* ---------- Persistent store (localStorage) ---------- */
  const KEY = 'meowtiply:v1';
  const DEFAULTS = {
    settings: { sfx: true, showZh: true, showPinyin: false, voiceover: false, voiceLang: 'both' },
    completed: {},      // { "3": true }
    lessonPos: {},      // { "3": 4 } last viewed card in each lesson
    stars: 0,
    bestTest: null,     // { score, total, date }
    tests: 0,
    practiceCorrect: 0,
    retryCorrect: 0,    // mistakes put right in Retry Mistakes rounds
    pet: null           // the kitten, once adopted (see pet.js)
  };

  const fresh = () => JSON.parse(JSON.stringify(DEFAULTS));   // never share the nested objects

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
      return Object.assign(fresh(), raw, { settings: Object.assign({}, DEFAULTS.settings, raw.settings || {}) });
    } catch (e) {
      return fresh();
    }
  }

  const Store = {
    state: load(),
    save() {
      try { localStorage.setItem(KEY, JSON.stringify(this.state)); } catch (e) { /* storage full or blocked */ }
      document.dispatchEvent(new CustomEvent('store:change'));
    },
    get settings() { return this.state.settings; },
    setSetting(k, v) { this.state.settings[k] = v; this.save(); },
    addStars(n) { this.state.stars += n; this.save(); },
    reset() {
      const settings = this.state.settings;
      this.state = fresh();
      this.state.settings = settings;
      this.save();
    }
  };

  /* ---------- DOM helper ---------- */
  function h(tag, attrs, ...kids) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v == null || v === false) continue;
        if (k === 'class') node.className = v;
        else if (k === 'text') node.textContent = v;
        else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
        else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
        else if (k === 'dataset') Object.assign(node.dataset, v);
        else node.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const kid of kids.flat()) {
      if (kid == null || kid === false) continue;
      node.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    }
    return node;
  }

  function mascot(pose, size, cls) {
    return h('img', { class: 'mascot ' + (cls || ''), src: `assets/mascot-${pose}.svg`, alt: '', width: size || 120, height: size || 120 });
  }

  /* ---------- Cat-item array ----------
     rows × cols grid of the table's item. Tap/hover a row to skip-count up to it. */
  function renderArray(rows, cols, table, opts) {
    const o = Object.assign({ interactive: true }, opts || {});
    const item = window.MData.ITEMS[table];
    const wrap = h('div', { class: 'array', role: 'img',
      'aria-label': `${rows} rows of ${cols} ${cols === 1 ? item.name : item.plural}` });
    const size = `clamp(16px, calc((min(100vw, 720px) - 140px) / ${cols + 1}), ${rows > 6 || cols > 6 ? 38 : 48}px)`;
    wrap.style.setProperty('--sz', size);

    const rowEls = [];
    for (let r = 0; r < rows; r++) {
      const row = h('div', { class: 'arr-row', dataset: { row: r } });
      for (let c = 0; c < cols; c++) {
        row.append(h('img', { src: item.file, alt: '', draggable: 'false', style: { animationDelay: (r * cols + c) * 12 + 'ms' } }));
      }
      row.append(h('span', { class: 'row-count', text: (r + 1) * cols }));
      rowEls.push(row);
      wrap.append(row);
    }

    let timer = null;
    function highlightTo(i) {
      rowEls.forEach((row, idx) => {
        row.classList.toggle('lit', idx <= i);
        row.classList.toggle('current', idx === i);
      });
    }
    function reset() { clearInterval(timer); timer = null; rowEls.forEach((r) => r.classList.remove('lit', 'current')); }
    function countAlong(onDone) {
      reset();
      let i = 0;
      highlightTo(0); window.MAudio.play('pop');
      timer = setInterval(() => {
        i++;
        if (i >= rows) { clearInterval(timer); timer = null; onDone && onDone(); return; }
        highlightTo(i); window.MAudio.play('pop');
      }, 650);
    }

    if (o.interactive) {
      rowEls.forEach((row, idx) => {
        row.addEventListener('click', () => { clearInterval(timer); highlightTo(idx); window.MAudio.play('pop'); });
        row.addEventListener('mouseenter', () => { if (!timer && matchMedia('(hover: hover)').matches) highlightTo(idx); });
      });
      wrap.addEventListener('mouseleave', () => { if (!timer && matchMedia('(hover: hover)').matches) reset(); });
    }

    return { el: wrap, highlightTo, countAlong, reset };
  }

  /* ---------- Bilingual chant card ---------- */
  function renderChants(fact, opts) {
    const o = Object.assign({ compact: false }, opts || {});
    const s = Store.settings;
    const box = h('div', { class: 'chants' + (o.compact ? ' compact' : '') });
    box.append(h('p', { class: 'chant-en', text: `“${fact.enChant}”` }));
    if (s.showZh && fact.zhChant) {
      box.append(h('p', { class: 'chant-zh', lang: 'zh-CN' }, fact.zhChant));
      if (s.showPinyin) box.append(h('p', { class: 'chant-py', text: fact.zhPinyin }));
    }
    if (window.MAudio.hasSpeech) {
      box.append(h('button', { class: 'speak-btn', 'aria-label': 'Read the chant aloud', title: 'Read aloud',
        onclick: (e) => { e.stopPropagation(); window.MAudio.speakFact(fact, Store.settings.voiceLang); } }, '🔊'));
    }
    return box;
  }

  function autoSpeak(fact) {
    if (Store.settings.voiceover) window.MAudio.speakFact(fact, Store.settings.voiceLang);
  }

  /* ---------- Feedback effects ---------- */
  function burst(x, y, count) {
    const layer = document.getElementById('burst');
    if (!layer || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const shapes = ['🐾', '⭐', '🐟', '✨', '🧶'];
    const n = count || 18;
    const cx = x == null ? window.innerWidth / 2 : x;
    const cy = y == null ? window.innerHeight / 2.4 : y;
    for (let i = 0; i < n; i++) {
      const p = h('span', { class: 'particle', text: shapes[i % shapes.length] });
      const ang = (Math.PI * 2 * i) / n + Math.random() * 0.5;
      const dist = 90 + Math.random() * 120;
      p.style.left = cx + 'px';
      p.style.top = cy + 'px';
      p.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
      p.style.setProperty('--dy', Math.sin(ang) * dist - 40 + 'px');
      p.style.setProperty('--rot', (Math.random() * 360 - 180) + 'deg');
      layer.append(p);
      setTimeout(() => p.remove(), 1100);
    }
  }

  let toastTimer = null;
  function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
  }

  /* ---------- Modal ---------- */
  function openModal(content, title) {
    const modal = document.getElementById('modal');
    const body = document.getElementById('modalBody');
    body.replaceChildren(h('h2', { id: 'modalTitle', class: 'modal-title', text: title || '' }), content);
    modal.hidden = false;
    document.getElementById('modalClose').focus();
  }
  function closeModal() { document.getElementById('modal').hidden = true; }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function track(event, params) {
    if (typeof window.gtag === 'function') window.gtag('event', event, params || {});
  }

  window.MUI = { Store, h, mascot, renderArray, renderChants, autoSpeak, burst, toast, openModal, closeModal, shuffle, pick, track };
})();
