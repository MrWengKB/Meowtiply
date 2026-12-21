/* Meowtiply — Learn mode: lesson picker, equation deck, skip-count arrays, Flip It! and Cat's Secret Tips */
(function () {
  'use strict';
  const { Store, h, mascot, renderArray, renderChants, autoSpeak, burst, toast, track } = window.MUI;
  const { FACTS, ITEMS, TIPS } = window.MData;
  const A = window.MAudio;

  let root;
  let lesson = null;   // current table number, or null for picker
  let idx = 0;         // card index: 0–9 facts, 10 = tip card
  let flipped = false;

  function mount(el) { root = el; }

  function show(table) {
    if (table) openLesson(table); else renderPicker();
  }

  /* ---------- Lesson picker ---------- */
  function renderPicker() {
    lesson = null;
    A.stopSpeech();
    const done = Object.keys(Store.state.completed).length;
    const greeting = done === 0 ? 'Hi there! Pick a times table to start learning.'
      : done === 10 ? 'Wow, you finished every lesson! Try Practice or Test Myself.'
      : `Great job! You have finished ${done} of 10 lessons.`;

    const grid = h('div', { class: 'lesson-grid' });
    for (let t = 1; t <= 10; t++) {
      const complete = !!Store.state.completed[t];
      grid.append(h('button', {
        class: 'paw-card' + (complete ? ' done' : ''),
        'aria-label': `${t} times table${complete ? ', completed' : ''}`,
        onclick: () => { A.play('tap'); location.hash = '#learn/' + t; }
      },
        h('span', { class: 'paw-toes', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i')),
        h('span', { class: 'paw-pad' },
          h('img', { src: ITEMS[t].file, alt: '', width: 40, height: 40 }),
          h('strong', { text: t + '×' })),
        complete ? h('img', { class: 'done-star', src: 'assets/icon-star.svg', alt: '', width: 30, height: 30 }) : null
      ));
    }

    root.replaceChildren(
      h('div', { class: 'hero' },
        mascot('wave', 130, 'bob'),
        h('div', { class: 'bubble' },
          h('h1', { text: 'Learn' }),
          h('p', { text: greeting }))),
      grid
    );
  }

  /* ---------- Lesson deck ---------- */
  function openLesson(t) {
    lesson = t;
    idx = Math.min(Store.state.lessonPos[t] || 0, 10);
    if (Store.state.completed[t]) idx = 0;
    track('lesson_open', { table: t });
    renderCard();
  }

  function go(delta) {
    const next = idx + delta;
    if (next < 0 || next > 10) return;
    idx = next;
    Store.state.lessonPos[lesson] = idx;
    Store.save();
    A.play('tap');
    renderCard();
  }

  function renderCard() {
    flipped = false;
    A.stopSpeech();
    const t = lesson;
    const head = h('div', { class: 'lesson-head' },
      h('button', { class: 'btn ghost small', onclick: () => { location.hash = '#learn'; } }, '← Lessons'),
      h('h1', {}, h('img', { src: ITEMS[t].file, alt: '', width: 36, height: 36 }), ` ${t}× Table`),
      h('span', { class: 'lesson-step', text: idx < 10 ? `${idx + 1} / 10` : 'Tip!' })
    );

    const dots = h('div', { class: 'dots', role: 'tablist', 'aria-label': 'Facts in this lesson' });
    for (let i = 0; i <= 10; i++) {
      dots.append(h('button', {
        class: 'dot' + (i === idx ? ' on' : '') + (i === 10 ? ' tip' : ''),
        'aria-label': i < 10 ? `${t} × ${i + 1}` : 'Secret tip',
        onclick: () => { idx = i; Store.state.lessonPos[t] = i; Store.save(); renderCard(); }
      }));
    }

    const body = idx < 10 ? factCard(FACTS[t][idx]) : tipCard(t);

    const nav = h('div', { class: 'deck-nav' },
      h('button', { class: 'btn ghost', disabled: idx === 0, onclick: () => go(-1) }, '← Back'),
      dots,
      idx < 10
        ? h('button', { class: 'btn', onclick: () => go(1) }, idx === 9 ? 'Secret tip →' : 'Next →')
        : h('button', { class: 'btn mint', onclick: finishLesson }, 'Finish lesson ✓')
    );

    root.replaceChildren(head, body, nav);
    if (idx < 10) autoSpeak(FACTS[t][idx]);
  }

  function factCard(f) {
    const eq = h('div', { class: 'equation', 'aria-live': 'polite' });
    const setEq = (a, b) => {
      eq.replaceChildren(
        h('span', { class: 'num' }, String(a)), h('span', { class: 'op' }, '×'),
        h('span', { class: 'num' }, String(b)), h('span', { class: 'op' }, '='),
        h('span', { class: 'num ans' }, String(f.product)));
    };
    setEq(f.factorA, f.factorB);

    const caption = h('p', { class: 'array-caption' });
    const setCaption = (r, c) => {
      const item = ITEMS[f.factorA];
      caption.textContent = `${r} row${r > 1 ? 's' : ''} of ${c} ${c === 1 ? item.name : item.plural}`;
    };
    setCaption(f.factorA, f.factorB);

    const stage = h('div', { class: 'array-stage' });
    let arr = renderArray(f.factorA, f.factorB, f.factorA);
    stage.append(arr.el);

    const countBtn = h('button', { class: 'btn sky', onclick: () => arr.countAlong() }, '🐾 Count together');
    const controls = h('div', { class: 'array-controls' }, countBtn);

    const chantHolder = h('div', {}, renderChants(f));
    let flipNote = null;
    if (f.isCommutativeRepeat) {
      const flipBtn = h('button', { class: 'btn flip-btn' }, '🔄 Flip It!');
      flipNote = h('p', { class: 'flip-note' },
        `You already met ${f.factorB} × ${f.factorA} in the ${f.factorB}× lesson. Flip it to see!`);
      flipBtn.addEventListener('click', () => {
        if (stage.classList.contains('turning')) return;
        A.play('flip');
        const grid = arr.el;
        stage.classList.add('turning');
        grid.classList.add(flipped ? 'turn-back' : 'turn');
        const done = () => {
          flipped = !flipped;
          const r = flipped ? f.factorB : f.factorA;
          const c = flipped ? f.factorA : f.factorB;
          arr = renderArray(r, c, f.factorA);
          arr.el.classList.add('settle');
          stage.replaceChildren(arr.el);
          stage.classList.remove('turning');
          setEq(r, c);
          setCaption(r, c);
          chantHolder.replaceChildren(renderChants(FACTS[r][c - 1]));
          flipNote.replaceChildren(
            h('strong', {}, `${f.factorA} × ${f.factorB} = ${f.factorB} × ${f.factorA}`),
            ` · ${f.factorA} rows of ${f.factorB} is the same as ${f.factorB} rows of ${f.factorA}. Both make ${f.product}!`);
          flipBtn.textContent = flipped ? '🔄 Flip back' : '🔄 Flip It!';
        };
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) done();
        else setTimeout(done, 700);
      });
      controls.append(flipBtn);
    }

    return h('article', { class: 'card fact-card' + (f.isCommutativeRepeat ? ' has-flip' : '') },
      f.isCommutativeRepeat ? h('span', { class: 'badge flip-badge', text: 'Turn-around fact!' }) : null,
      eq,
      chantHolder,
      stage,
      caption,
      controls,
      flipNote,
      h('p', { class: 'hint', text: 'Tap a row to skip-count!' })
    );
  }

  /* ---------- Cat's Secret Tip ---------- */
  function tipCard(t) {
    const tip = TIPS[t];
    const list = h('ul', { class: 'tip-list' });
    FACTS[t].forEach((f) => {
      const ansStr = tip.kind === 'nine' && f.product < 10 ? '0' + f.product : String(f.product);
      const digits = Array.from(ansStr).map((d, i) => h('span', { class: 'dg', dataset: { pos: i, of: ansStr.length } }, d));
      const li = h('li', { dataset: { b: f.factorB } },
        h('span', { class: 'lhs' }, `${t} × `, h('span', { class: 'mult', text: f.factorB }), ' = '),
        h('span', { class: 'ans' }, digits),
        h('span', { class: 'extra' }));
      list.append(li);
    });

    const secret = h('div', { class: 'secret', hidden: true },
      h('p', { class: 'secret-en', text: tip.secret }),
      Store.settings.showZh ? h('p', { class: 'secret-zh', lang: 'zh-CN', text: tip.zh }) : null);

    const revealBtn = h('button', { class: 'btn coral', onclick: () => {
      reveal(list, tip, t);
      secret.hidden = false;
      revealBtn.hidden = true;
      A.play('chime');
      burst();
    } }, '🔍 Reveal the secret');

    const card = h('article', { class: 'card tip-card' },
      h('div', { class: 'tip-head' },
        mascot('tip', 110, 'bob'),
        h('div', {}, h('h2', { text: 'Cat\'s Secret Tip!' }), h('p', { class: 'tip-ask', text: tip.ask }))),
      list,
      revealBtn,
      secret);

    if (tip.kind === 'nine') card.append(nineChecker());
    return card;
  }

  function reveal(list, tip, t) {
    list.classList.add('revealed', 'k-' + tip.kind);
    list.querySelectorAll('li').forEach((li) => {
      const b = +li.dataset.b;
      const p = t * b;
      const digits = li.querySelectorAll('.dg');
      const last = digits[digits.length - 1];
      const extra = li.querySelector('.extra');
      switch (tip.kind) {
        case 'self': li.classList.add('hl'); break;
        case 'last': last.classList.add('hl'); break;
        case 'sum': {
          const s = String(p).split('').reduce((x, y) => x + +y, 0);
          const s2 = s > 9 ? String(s).split('').reduce((x, y) => x + +y, 0) : s;
          extra.textContent = ` → ${String(p).split('').join(' + ')} = ${s}${s !== s2 ? ' → ' + s2 : ''}`;
          break;
        }
        case 'double': extra.textContent = ` ← double of 2 × ${b} = ${2 * b}`; break;
        case 'sameEnd':
          if (b % 2 === 0 && b < 10) { li.classList.add('hl-mult'); last.classList.add('hl'); }
          break;
        case 'nine':
          digits[0].classList.add('hl-a');
          digits[1].classList.add('hl-b');
          extra.textContent = ` → ${digits[0].textContent} + ${digits[1].textContent} = 9`;
          break;
      }
    });
  }

  function nineChecker() {
    const out = h('div', { class: 'checker-out', 'aria-live': 'polite' });
    const picks = h('div', { class: 'checker-picks' });
    const choose = (k) => {
      picks.querySelectorAll('button').forEach((b) => b.classList.toggle('on', +b.dataset.k === k));
      const p = 9 * k;
      const tens = Math.floor(p / 10), ones = p % 10;
      A.play('pop');
      out.replaceChildren(
        h('p', { class: 'checker-eq' }, `9 × ${k} = `, h('span', { class: 'hl-a', text: tens }), h('span', { class: 'hl-b', text: ones })),
        h('p', {}, '✅ Tens digit ', h('span', { class: 'hl-a', text: tens }), ` is ${k} − 1`),
        h('p', {}, '✅ ', h('span', { class: 'hl-a', text: tens }), ' + ', h('span', { class: 'hl-b', text: ones }), ' = 9'));
    };
    for (let k = 1; k <= 10; k++) {
      picks.append(h('button', { class: 'chip', dataset: { k }, onclick: () => choose(k) }, `9 × ${k}`));
    }
    return h('div', { class: 'checker' },
      h('h3', { text: '🔢 Digit checker' }),
      h('p', { class: 'hint', text: 'Pick a 9× fact and check the secret.' }),
      picks, out);
  }

  /* ---------- Finish ---------- */
  function finishLesson() {
    const t = lesson;
    lesson = null;
    const first = !Store.state.completed[t];
    Store.state.completed[t] = true;
    Store.state.lessonPos[t] = 0;
    if (first) Store.state.stars += 1;
    Store.save();
    A.play('meow');
    setTimeout(() => A.play('fanfare'), 500);
    burst(null, null, 28);
    track('lesson_complete', { table: t });

    const nextT = t < 10 ? t + 1 : null;
    root.replaceChildren(h('div', { class: 'card done-card' },
      mascot('celebrate', 170, 'jump'),
      h('h1', { text: `You finished the ${t}× lesson!` }),
      first ? h('p', { class: 'star-earned' }, h('img', { src: 'assets/icon-star.svg', alt: '', width: 32, height: 32 }), ' +1 star') : null,
      h('p', { text: 'Ready to practise what you learned?' }),
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn mint', onclick: () => { location.hash = '#practice/' + t; } }, `Practise ${t}×`),
        nextT ? h('button', { class: 'btn', onclick: () => { location.hash = '#learn/' + nextT; } }, `Next: ${nextT}× →`) : null,
        h('button', { class: 'btn ghost', onclick: () => { location.hash = '#learn'; } }, 'All lessons'))
    ));
    if (first) toast('Lesson complete! +1 ⭐');
  }

  function onKey(e) {
    if (lesson == null) return;
    if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'ArrowLeft') go(-1);
  }

  window.MLearn = { mount, show, onKey };
})();
