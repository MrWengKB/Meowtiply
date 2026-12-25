/* Meowtiply — Practice (guided, forgiving) and Test Myself (strict assessment) */
(function () {
  'use strict';
  const { Store, h, mascot, renderArray, renderChants, autoSpeak, burst, toast, openModal, shuffle, pick, track } = window.MUI;
  const { FACTS, ITEMS, PRAISE, ENCOURAGE } = window.MData;
  const A = window.MAudio;

  /* ---------- Question generation ---------- */
  function makeQuestions(tables, type, n) {
    const pool = [];
    tables.forEach((t) => { for (let m = 1; m <= 10; m++) pool.push([t, m]); });
    const out = [];
    let deck = [];
    let last = null;
    while (out.length < n) {
      if (!deck.length) deck = shuffle(pool);
      let pair = deck.pop();
      if (last && pool.length > 1 && pair[0] === last[0] && pair[1] === last[1]) { deck.unshift(pair); pair = deck.pop(); }
      last = pair;
      out.push(makeQuestion(pair[0], pair[1], type));
    }
    return out;
  }

  function makeQuestion(a, b, type) {
    let blank = 'p';
    if (type === 'missing') blank = Math.random() < 0.5 ? 'a' : 'b';
    else if (type === 'mixed') blank = pick(['p', 'p', 'a', 'b']);
    const p = a * b;
    return { a, b, p, blank, answer: blank === 'p' ? p : blank === 'a' ? a : b };
  }

  const fact = (q) => FACTS[q.a][q.b - 1];

  function questionEl(q, input, state) {
    const slot = (v) => h('span', { class: 'num slot ' + (state || ''), 'aria-label': 'your answer' }, input === '' ? '?' : input);
    const part = (key, v) => (q.blank === key ? slot() : h('span', { class: 'num' }, String(v)));
    return h('div', { class: 'equation big' },
      part('a', q.a), h('span', { class: 'op' }, '×'), part('b', q.b),
      h('span', { class: 'op' }, '='), part('p', q.p));
  }

  const qText = (q, given) => {
    const g = (key, v) => (q.blank === key ? `[${given == null ? '?' : given}]` : v);
    return `${g('a', q.a)} × ${g('b', q.b)} = ${g('p', q.p)}`;
  };

  /* ---------- Shared setup widgets ---------- */
  function tablePicker(selected, single, onChange) {
    const wrap = h('div', { class: 'table-picker' });
    const draw = () => {
      wrap.replaceChildren();
      for (let t = 1; t <= 10; t++) {
        const on = selected.has(t);
        wrap.append(h('button', {
          class: 'chip table-chip' + (on ? ' on' : ''),
          'aria-pressed': on ? 'true' : 'false',
          onclick: () => {
            A.play('tap');
            if (single || selected.size === 10) { selected.clear(); selected.add(t); }  // tapping one table while all are chosen means "just this one"
            else if (on) selected.delete(t); else selected.add(t);
            draw(); onChange && onChange();
          }
        }, h('img', { src: ITEMS[t].file, alt: '', width: 26, height: 26 }), `${t}×`));
      }
    };
    draw();
    return { el: wrap, redraw: draw };
  }

  function segmented(options, value, onPick) {
    const wrap = h('div', { class: 'seg big' });
    options.forEach(([v, label]) => {
      wrap.append(h('button', {
        class: v === value ? 'on' : '', 'aria-pressed': v === value ? 'true' : 'false',
        onclick: (e) => {
          A.play('tap');
          wrap.querySelectorAll('button').forEach((b) => { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); });
          e.currentTarget.classList.add('on'); e.currentTarget.setAttribute('aria-pressed', 'true');
          onPick(v);
        }
      }, label));
    });
    return wrap;
  }

  const TYPE_OPTIONS = [['standard', '3 × 4 = ?'], ['missing', '3 × ? = 12'], ['mixed', 'Mixed']];

  /* ---------- Number pad ---------- */
  function numpad(onDigit, onBack, onCheck, checkLabel) {
    const pad = h('div', { class: 'numpad' });
    [1, 2, 3, 4, 5, 6, 7, 8, 9].forEach((d) => pad.append(h('button', { class: 'key', onclick: () => onDigit(String(d)) }, String(d))));
    pad.append(h('button', { class: 'key back', 'aria-label': 'Backspace', onclick: onBack }, '⌫'));
    pad.append(h('button', { class: 'key', onclick: () => onDigit('0') }, '0'));
    pad.append(h('button', { class: 'key check', 'aria-label': checkLabel, onclick: onCheck }, '✓'));
    return pad;
  }

  /* =========================================================
     Quiz session (used by both Practice and Test)
     ========================================================= */
  function createQuiz(root, mode) {
    const isTest = mode === 'test';
    let cfg = isTest
      ? { tables: new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), type: 'standard', count: 10 }
      : { pick: 'quick', tables: new Set([2]), type: 'standard', count: 10 };
    let qs = [], i = 0, input = '', locked = false, active = false;
    let tries = 0, firstTry = 0, answered = 0;
    let answers = [];  // test: { q, given }
    let endless = false;
    let retry = false;   // a Retry Mistakes round: its own star rule, and never a personal best

    /* ---- setup ---- */
    function setup(preset) {
      active = false;
      A.stopSpeech();
      if (preset) {
        if (!isTest) { cfg.pick = 'quick'; }
        cfg.tables = new Set([preset]);
      }
      const startBtn = h('button', { class: 'btn big mint start-btn' }, isTest ? '🏆 Start test' : '✏️ Start practice');
      const refresh = () => { startBtn.disabled = cfg.tables.size === 0; };
      let picker;

      const sections = [];
      if (!isTest) {
        const pickModeSeg = segmented([['quick', 'Quick Match'], ['mix', 'Custom Mix']], cfg.pick, (v) => {
          cfg.pick = v;
          if (v === 'quick' && cfg.tables.size !== 1) {
            const first = Math.min(...(cfg.tables.size ? cfg.tables : [2]));
            cfg.tables = new Set([first]);
          }
          picker = tablePicker(cfg.tables, v === 'quick', refresh);
          pickerHolder.replaceChildren(picker.el);
          pickHint.textContent = v === 'quick' ? 'Choose one times table.' : 'Choose as many times tables as you like.';
          refresh();
        });
        const pickHint = h('p', { class: 'hint', text: cfg.pick === 'quick' ? 'Choose one times table.' : 'Choose as many times tables as you like.' });
        picker = tablePicker(cfg.tables, cfg.pick === 'quick', refresh);
        const pickerHolder = h('div', {}, picker.el);
        sections.push(h('div', { class: 'setup-block' }, h('h3', { text: 'Which tables?' }), pickModeSeg, pickHint, pickerHolder));
        sections.push(h('div', { class: 'setup-block' }, h('h3', { text: 'Question type' }),
          segmented(TYPE_OPTIONS, cfg.type, (v) => { cfg.type = v; })));
        sections.push(h('div', { class: 'setup-block' }, h('h3', { text: 'How many questions?' }),
          segmented([[5, '5'], [10, '10'], [15, '15'], [0, 'Endless ∞']], cfg.count, (v) => { cfg.count = v; })));
      } else {
        const chosen = h('p', { class: 'hint' });
        const baseRefresh = refresh;
        const refreshTest = () => {
          baseRefresh();
          const list = [...cfg.tables].sort((x, y) => x - y);
          chosen.textContent = list.length === 10 ? 'Testing all tables, 1× to 10×. Tap one table to test just that one.'
            : list.length ? 'Testing: ' + list.map((t) => t + '×').join(', ') : 'Pick at least one table.';
        };
        picker = tablePicker(cfg.tables, false, refreshTest);
        const quick = (set) => () => { A.play('tap'); cfg.tables.clear(); set.forEach((t) => cfg.tables.add(t)); picker.redraw(); refreshTest(); };
        sections.push(h('div', { class: 'setup-block' }, h('h3', { text: 'Which tables?' }),
          h('div', { class: 'btn-row tight' },
            h('button', { class: 'btn small ghost', onclick: quick([1, 2, 3, 4, 5]) }, '1–5'),
            h('button', { class: 'btn small ghost', onclick: quick([6, 7, 8, 9, 10]) }, '6–10'),
            h('button', { class: 'btn small ghost', onclick: quick([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) }, 'All 1–10')),
          picker.el, chosen));
        refreshTest();
        sections.push(h('div', { class: 'setup-block' }, h('h3', { text: 'Question type' }),
          segmented(TYPE_OPTIONS, cfg.type, (v) => { cfg.type = v; })));
        sections.push(h('div', { class: 'setup-block' }, h('h3', { text: 'How many questions?' }),
          segmented([[10, '10'], [20, '20']], cfg.count, (v) => { cfg.count = v; })));
      }

      startBtn.addEventListener('click', () => { A.unlock(); start(makeQuestions([...cfg.tables], cfg.type, cfg.count || 20), !cfg.count && !isTest); });
      refresh();

      root.replaceChildren(
        h('div', { class: 'hero' },
          mascot(isTest ? 'celebrate' : 'wave', 120, 'bob'),
          h('div', { class: 'bubble' },
            h('h1', { text: isTest ? 'Test Myself' : 'Practice' }),
            h('p', { text: isTest
              ? 'No hints and no second tries. Show what you know!'
              : 'Take your time. If you get stuck, the cats will help you count.' }))),
        h('div', { class: 'card setup-card' }, sections, startBtn)
      );
    }

    /* ---- play ---- */
    function start(questions, isEndless, isRetry) {
      retry = !!isRetry;
      qs = questions; i = 0; firstTry = 0; answered = 0; answers = []; endless = !!isEndless;
      active = true;
      track(isTest ? 'test_start' : 'practice_start', { tables: [...cfg.tables].join(','), type: cfg.type, count: cfg.count });
      next(true);
    }

    function next(first) {
      if (!first) i++;
      if (i >= qs.length) {
        if (endless) qs = qs.concat(makeQuestions([...cfg.tables], cfg.type, 20));
        else return isTest ? results() : summary();
      }
      input = ''; locked = false; tries = 0;
      renderPlay();
    }

    let qHolder, feedback, progressFill;
    function renderPlay(feedbackEl) {
      const q = qs[i];
      const total = endless ? null : qs.length;
      const top = h('div', { class: 'play-top' },
        h('button', { class: 'btn ghost small', onclick: () => (endless && answered ? summary() : setup()) }, endless ? 'Finish' : '✕ Quit'),
        h('span', { class: 'q-count', text: total ? `Question ${i + 1} of ${total}` : `Question ${i + 1}` }),
        h('span', { class: 'paw-score', title: isTest ? '' : 'Right on the first try' }, isTest ? (cfg.type === 'standard' ? '' : '') : `🐾 ${firstTry}`));
      progressFill = h('div', { class: 'progress-fill', style: { width: total ? (i / total * 100) + '%' : '0%' } });
      qHolder = h('div', { class: 'q-holder' }, questionEl(q, input));
      feedback = h('div', { class: 'feedback', 'aria-live': 'polite' });
      if (feedbackEl) feedback.append(feedbackEl);

      root.replaceChildren(
        top,
        h('div', { class: 'progress' }, progressFill),
        h('div', { class: 'card play-card' + (isTest ? ' test' : '') }, qHolder, feedback),
        numpad(type, back, check, isTest ? 'Submit answer' : 'Check answer')
      );
    }

    function redrawQuestion(state) { qHolder.replaceChildren(questionEl(qs[i], input, state)); }

    function type(d) {
      if (locked || !active) return;
      if (input.length >= 3) return;
      if (input === '0') input = '';
      input += d;
      A.play('tap');
      redrawQuestion();
    }
    function back() {
      if (locked || !active) return;
      input = input.slice(0, -1);
      redrawQuestion();
    }

    function check() {
      if (locked || !active) return;
      if (input === '') { qHolder.classList.remove('shake'); void qHolder.offsetWidth; qHolder.classList.add('shake'); return; }
      const q = qs[i];
      const given = parseInt(input, 10);

      if (isTest) {
        answers.push({ q, given });
        A.play('tap');
        locked = true;
        redrawQuestion('submitted');
        setTimeout(() => next(), 250);
        return;
      }

      tries++;
      if (given === q.answer) {
        locked = true;
        answered++;
        if (tries === 1) {
          firstTry++; Store.state.practiceCorrect++;
          if (Store.state.practiceCorrect % 5 === 0) { Store.state.stars += 1; toast('5 right first time! +1 ⭐'); }
          Store.save();
        }
        redrawQuestion('right');
        A.play('chime');
        const rect = qHolder.getBoundingClientRect();
        burst(rect.left + rect.width / 2, rect.top + rect.height / 2);
        const f = fact(q);
        const nextBtn = h('button', { class: 'btn mint', onclick: () => { clearTimeout(advanceTimer); next(); } }, 'Next →');
        feedback.replaceChildren(h('div', { class: 'fb good' },
          mascot('celebrate', 90, 'jump'),
          h('div', { class: 'fb-text' }, h('p', { class: 'fb-title', text: pick(PRAISE) }), renderChants(f, { compact: true })),
          nextBtn));
        autoSpeak(f);
        const advanceTimer = setTimeout(() => { if (qs[i] === q && active) next(); }, Store.settings.voiceover ? 4200 : 2600);
      } else {
        A.play('boing');
        redrawQuestion('wrong');
        input = '';
        const arr = renderArray(q.a, q.b, q.a);
        feedback.replaceChildren(h('div', { class: 'fb retry' },
          h('div', { class: 'fb-row' },
            mascot('encourage', 80, 'wobble'),
            h('div', { class: 'fb-text' },
              h('p', { class: 'fb-title', text: pick(ENCOURAGE) }),
              h('p', { class: 'hint', text: `Here are ${q.a} rows of ${q.b}. Tap the rows to skip-count, then try again!` }))),
          h('div', { class: 'array-stage small' }, arr.el),
          h('button', { class: 'btn sky small', onclick: () => arr.countAlong() }, '🐾 Count together')));
        setTimeout(() => { if (qs[i] === q) redrawQuestion(); }, 700);
      }
    }

    /* ---- practice summary ---- */
    function summary() {
      active = false;
      A.play('meow');
      burst(null, null, 24);
      const total = endless ? answered : qs.length;
      track('practice_complete', { total, first_try: firstTry });
      root.replaceChildren(h('div', { class: 'card done-card' },
        mascot(firstTry >= total * 0.7 ? 'celebrate' : 'purr', 160, 'jump'),
        h('h1', { text: 'Practice done!' }),
        h('p', { class: 'big-score' }, `${firstTry}`, h('small', { text: ` / ${total}` })),
        h('p', { text: 'right on the first try. Every try makes your brain stronger!' }),
        h('div', { class: 'btn-row' },
          h('button', { class: 'btn mint', onclick: () => start(makeQuestions([...cfg.tables], cfg.type, cfg.count || 20), endless) }, 'Practise again'),
          h('button', { class: 'btn', onclick: () => setup() }, 'Change setup'),
          h('button', { class: 'btn ghost', onclick: () => { location.hash = '#test'; } }, 'Test Myself →'))
      ));
    }

    /* ---- test results ---- */
    function results() {
      active = false;
      const total = answers.length;
      const correct = answers.filter((x) => x.given === x.q.answer).length;
      const pct = correct / total;
      let starsEarned = pct >= 0.9 ? 3 : pct >= 0.7 ? 2 : pct >= 0.4 ? 1 : 0;
      if (retry) {   // every 3 mistakes put right earn 1 star; the count carries over between rounds
        const before = Store.state.retryCorrect;
        Store.state.retryCorrect += correct;
        starsEarned = Math.floor(Store.state.retryCorrect / 3) - Math.floor(before / 3);
      } else Store.state.tests++;
      Store.state.stars += starsEarned;
      const best = Store.state.bestTest;
      const newBest = !retry && (!best || pct > best.score / best.total);
      if (newBest) Store.state.bestTest = { score: correct, total, date: new Date().toISOString().slice(0, 10) };
      Store.save();
      track(retry ? 'retry_complete' : 'test_complete', { score: correct, total });

      A.play(pct >= 0.7 ? 'fanfare' : 'meow');
      if (pct >= 0.7) setTimeout(() => burst(null, null, 30), 200);

      const starsRow = h('div', { class: 'stars-row', 'aria-label': `${starsEarned} of 3 stars` });
      for (let s = 0; s < 3; s++) {
        starsRow.append(h('img', { src: 'assets/icon-star.svg', alt: '', width: 56, height: 56,
          class: s < starsEarned ? 'star on' : 'star off', style: { animationDelay: s * 180 + 'ms' } }));
      }

      const message = retry && pct === 1 ? 'You fixed them all!'
        : pct === 1 ? 'A perfect score! You\'re the top cat!'
        : pct >= 0.9 ? 'Amazing! Nearly perfect!'
        : pct >= 0.7 ? 'Great work! Keep it up!'
        : pct >= 0.4 ? 'Good effort! Let\'s review the tricky ones.'
        : 'Keep practising. The cats believe in you!';

      const mistakes = answers.filter((x) => x.given !== x.q.answer);
      const list = h('ul', { class: 'mistakes' });
      mistakes.forEach(({ q, given }) => {
        const f = fact(q);
        list.append(h('li', { class: 'mistake' },
          h('div', { class: 'm-head' },
            h('span', { class: 'm-q' }, qText(q)),
            h('span', { class: 'm-yours' }, 'You said ', h('s', { text: given })),
            h('span', { class: 'm-right' }, 'Answer ', h('strong', { text: q.answer }))),
          renderChants(f, { compact: true }),
          h('button', { class: 'btn sky small', onclick: () => {
            const arr = renderArray(q.a, q.b, q.a);
            openModal(h('div', { class: 'modal-array' },
              h('div', { class: 'equation' }, `${q.a} × ${q.b} = ${q.p}`),
              renderChants(f),
              h('div', { class: 'array-stage' }, arr.el),
              h('button', { class: 'btn sky', onclick: () => arr.countAlong() }, '🐾 Count together')),
              `${q.a} rows of ${q.b}`);
          } }, '👀 Show me')));
      });

      root.replaceChildren(h('div', { class: 'card results-card' },
        mascot(pct >= 0.7 ? 'celebrate' : 'encourage', 150, pct >= 0.7 ? 'jump' : 'wobble'),
        h('p', { class: 'big-score' }, String(correct), h('small', { text: ` / ${total}` })),
        retry ? null : starsRow,
        h('p', { class: 'result-msg', text: message }),
        newBest && Store.state.tests > 1 ? h('p', { class: 'badge best', text: '🏅 New personal best!' }) : null,
        starsEarned ? h('p', { class: 'star-earned', text: `+${starsEarned} star${starsEarned > 1 ? 's' : ''}` }) : null,
        retry ? h('p', { class: 'hint', text: `Every 3 mistakes you fix earn 1 ⭐. ${3 - Store.state.retryCorrect % 3} more to go for the next one!` }) : null,
        h('div', { class: 'btn-row' },
          mistakes.length ? h('button', { class: 'btn coral', onclick: () => {
            start(shuffle(mistakes.map((m) => Object.assign({}, m.q))), false, true);
          } }, '🔁 Retry Mistakes') : null,
          h('button', { class: 'btn mint', onclick: () => setup() }, 'Try Another Test'),
          h('button', { class: 'btn ghost', onclick: () => { location.hash = '#learn'; } }, 'Back to Learn'))),
        ...(mistakes.length ? [h('section', { class: 'card review' },
          h('h2', { text: 'Let\'s learn from these' }), list)] : []));
      if (starsEarned) toast(`+${starsEarned} ⭐`);
    }

    function onKey(e) {
      if (!active) return false;
      if (/^[0-9]$/.test(e.key)) { type(e.key); return true; }
      if (e.key === 'Backspace') { back(); return true; }
      if (e.key === 'Enter') {
        if (locked && !isTest) { const nb = feedback.querySelector('.fb.good .btn'); if (nb) nb.click(); }
        else check();
        return true;
      }
      return false;
    }

    function leave() { active = false; }
    function isActive() { return active; }

    return { setup, onKey, leave, isActive };
  }

  window.MQuiz = { createQuiz };
})();
