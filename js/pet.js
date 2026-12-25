/* Meowtiply — My Kitten: adopt, care, level up, and spend stars in the shop */
(function () {
  'use strict';
  const { Store, h, burst, toast, openModal, closeModal, track, pick } = window.MUI;
  const { ITEMS, LEVEL_OUTFITS, CATEGORIES, LEVELS, TITLES, REWARDS, RULES } = window.MPetData;
  const { kitten, outfitIcon, COATS } = window.MPetArt;
  const A = window.MAudio;
  const DAY = 86400000;
  const byId = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  const icon = (item) => (item.slot ? outfitIcon(item.id) : `assets/${item.icon}.svg`);

  let root = null;
  let shopTab = 'food';
  let mood = null;          // short-lived reaction
  let moodTimer = null;
  let say = '';

  /* ---------- State ---------- */
  const today = () => new Date().toDateString();
  const clamp = (v) => Math.max(0, Math.min(100, v));

  function newPet(name, coat) {
    return {
      name, coat, affection: 0, health: 70, happy: 70, level: 1, updated: Date.now(),
      bag: Object.assign({}, RULES.welcome),   // food & medicine counts
      owned: {},                                // toys, furniture & outfits
      worn: {},                                 // slot -> outfit id
      day: { date: '', treats: 0, cuddles: 0, plays: {}, vitamins: false }
    };
  }

  /* Drift the meters for the time that has passed, and start a new day's allowances */
  function refresh() {
    const p = Store.state.pet;
    if (!p) return null;
    if (!p.worn) {                              // kittens adopted before outfits existed keep what they wore
      p.worn = {};
      LEVEL_OUTFITS.forEach((o) => { if (p.level >= o.level) p.worn[o.slot] = o.id; });
    }
    const now = Date.now();
    const days = Math.max(0, now - p.updated) / DAY;
    const furniture = ITEMS.filter((i) => i.cat === 'furniture' && p.owned[i.id]).length;
    const slow = 1 - furniture * RULES.furnitureSlow;
    const drift = (v, perDay) => (v <= RULES.floor ? v : Math.max(RULES.floor, v - perDay * days * slow));
    p.health = drift(p.health, RULES.healthPerDay);
    p.happy = drift(p.happy, RULES.happyPerDay);
    p.updated = now;
    if (p.day.date !== today()) {
      const firstEver = !p.day.date;
      p.day = { date: today(), treats: 0, cuddles: 0, plays: {}, vitamins: false };
      if (!firstEver) { p.affection += RULES.visitLove; say = `${p.name} is so happy you came back! +${RULES.visitLove} 💗`; }
    }
    checkLevel(p);
    Store.save();
    return p;
  }

  const isSick = (p) => p.health < RULES.sickBelow;

  function checkLevel(p) {
    let gained = 0;
    while (p.level < LEVELS.length && p.affection >= LEVELS[p.level] &&
      p.health >= RULES.levelNeeds && p.happy >= RULES.levelNeeds) {
      p.level++; gained++;
      const prize = LEVEL_OUTFITS.find((o) => o.level === p.level);
      if (prize) p.worn[prize.slot] = prize.id;
    }
    if (gained) {
      const reward = REWARDS[p.level];
      setTimeout(() => {
        A.play('fanfare'); burst(null, null, 30);
        toast(`Level ${p.level}! ${p.name} is now a ${TITLES[p.level - 1]} 🎉` + (reward ? ` New: ${reward}!` : ''));
      }, 350);
      track('pet_level_up', { level: p.level });
    }
  }

  function baseMood(p) {
    if (isSick(p)) return 'sick';
    if (p.happy < 45) return 'sad';
    const hour = new Date().getHours();
    if (hour >= 21 || hour < 7) return 'sleepy';
    return 'happy';
  }

  /* Bring the kitten into view so its reaction is seen */
  const lookAtKitten = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  function react(m, message) {
    mood = m; say = message;
    clearTimeout(moodTimer);
    moodTimer = setTimeout(() => { mood = null; say = ''; if (root && !root.hidden) render(); }, 2600);
  }

  function chatter(p) {
    if (isSick(p)) return `Achoo! ${p.name} has the sniffles. Medicine will help.`;
    if (p.happy < 45) return `${p.name} misses you. How about a cuddle or a game?`;
    if (p.health < RULES.levelNeeds) return `${p.name} is a bit tired. A good meal would help.`;
    if (p.happy < RULES.levelNeeds) return `${p.name} wants to play!`;
    if (baseMood(p) === 'sleepy') return `${p.name} is getting sleepy… Purr…`;
    return pick([`Meow! I love you!`, `Purr… tap me for a cuddle.`, `Let's learn some times tables together!`]);
  }

  /* ---------- Actions ---------- */
  function commit(p) { checkLevel(p); Store.save(); render(); }

  function cuddle() {
    const p = refresh();
    if (p.day.cuddles < RULES.cuddlesPerDay) {
      p.day.cuddles++;
      p.affection += 1; p.happy = clamp(p.happy + 2);
      react('love', 'Purrrr… +1 💗');
    } else {
      react('love', 'Purrrr… that was lots of cuddles today!');
    }
    A.play('meow');
    commit(p);
  }

  function gain(p, item, love) {
    p.health = clamp(p.health + (item.health || 0));
    p.happy = clamp(p.happy + (item.happy || 0));
    p.affection += love;
  }

  function useItem(id) {
    const p = refresh();
    const item = byId[id];
    const consumable = item.cat === 'food' || item.cat === 'medicine';
    if (consumable && !(p.bag[id] > 0)) return;
    setTimeout(lookAtKitten, 0);

    if (item.cat === 'food') {
      if (p.day.treats >= RULES.treatsPerDay) { react('happy', `${p.name}'s tummy is full! More treats tomorrow.`); return render(); }
      p.day.treats++;
    }
    if (id === 'medicine' && !isSick(p)) { react('happy', `${p.name} is not sick. Keep the medicine for later.`); return render(); }
    if (id === 'vitamins') {
      if (p.day.vitamins) { react('happy', 'Vitamins are once a day. Try again tomorrow!'); return render(); }
      p.day.vitamins = true;
    }

    let love = item.love;
    if (consumable) {
      p.bag[id]--;
      gain(p, item, love);
      A.play(item.cat === 'food' ? 'chime' : 'pop');
      if (item.cat === 'food') react('eat', `Yum, yum! +${love} 💗`);
      else react('love', `All better! Thank you! +${love} 💗`);
    } else {
      const plays = p.day.plays[id] || 0;
      if (plays >= RULES.playsPerToy) love = 0;
      p.day.plays[id] = plays + 1;
      gain(p, item, love);
      A.play('pop');
      react(id === 'brush' ? 'love' : 'play', love ? `Wheee! +${love} 💗` : 'So fun! (No more 💗 from this today.)');
    }
    track('pet_use_item', { item: id });
    commit(p);
  }

  function buy(item) {
    const p = refresh();
    if (Store.state.stars < item.price) return;
    Store.state.stars -= item.price;
    if (item.cat === 'food' || item.cat === 'medicine') {
      p.bag[item.id] = (p.bag[item.id] || 0) + 1;
      toast(`${item.name} is in your basket 🧺`);
    } else {
      p.owned[item.id] = true;
      setTimeout(lookAtKitten, 0);
      if (item.cat === 'furniture') {
        p.affection += item.love;
        p.happy = clamp(p.happy + 8);
        react('love', `A ${item.name.toLowerCase()} for me? +${item.love} 💗`);
      } else if (item.cat === 'outfit') {
        p.worn[item.slot] = item.id;
        p.affection += item.love;
        p.happy = clamp(p.happy + 5);
        react('love', `How do I look? +${item.love} 💗`);
      } else react('play', 'A new toy! Tap it to play.');
      toast(`You got the ${item.name.toLowerCase()}! 🎉`);
    }
    A.play('chime');
    burst(null, null, 14);
    track('pet_buy', { item: item.id, price: item.price });
    commit(p);
  }

  /* Put an outfit on, or take it off if it is already worn */
  function toggleWear(o) {
    const p = refresh();
    const on = p.worn[o.slot] === o.id;
    if (on) delete p.worn[o.slot]; else p.worn[o.slot] = o.id;
    setTimeout(lookAtKitten, 0);
    react(on ? 'happy' : 'love', on ? 'All comfy again!' : 'How do I look?');
    A.play('pop');
    commit(p);
  }

  function confirmBuy(item) {
    const p = Store.state.pet;
    const picture = item.cat === 'outfit'       // try it on before buying
      ? art({ coat: p.coat, mood: 'happy', worn: Object.values(Object.assign({}, p.worn, { [item.slot]: item.id })) })
      : h('img', { src: icon(item), alt: '', width: 96, height: 96 });
    const short = item.price - Store.state.stars;
    const body = short > 0
      ? h('div', { class: 'buy-box' },
        picture,
        h('p', { text: `You need ${short} more ⭐. Do a test or some practice to earn stars!` }),
        h('div', { class: 'btn-row' },
          h('button', { class: 'btn mint', onclick: () => { closeModal(); location.hash = '#practice'; } }, '✏️ Practice'),
          h('button', { class: 'btn', onclick: () => { closeModal(); location.hash = '#test'; } }, '🏆 Test')))
      : h('div', { class: 'buy-box' },
        picture,
        h('p', { text: `Spend ${item.price} of your ${Store.state.stars} ⭐?` }),
        h('div', { class: 'btn-row' },
          h('button', { class: 'btn mint', onclick: () => { closeModal(); buy(item); } }, `Buy for ${item.price} ⭐`),
          h('button', { class: 'btn ghost', onclick: closeModal }, 'Not now')));
    openModal(body, item.name);
  }

  /* ---------- Screens ---------- */
  function art(opts) {
    const d = h('div', { class: 'kitten-art' });
    d.innerHTML = kitten(opts);   // our own static SVG; no user text goes into it
    return d;
  }

  function adoptScreen() {
    let coat = 'ginger';
    const preview = h('div', { class: 'adopt-preview' });
    const draw = () => preview.replaceChildren(art({ coat, mood: 'happy' }));
    const coats = h('div', { class: 'coat-row', role: 'group', 'aria-label': 'Kitten colour' });
    Object.entries(COATS).forEach(([key, c]) => {
      coats.append(h('button', {
        class: 'coat' + (key === coat ? ' on' : ''), type: 'button', 'aria-pressed': key === coat ? 'true' : 'false',
        onclick: (e) => {
          coat = key; A.play('tap');
          coats.querySelectorAll('.coat').forEach((b) => { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); });
          e.currentTarget.classList.add('on'); e.currentTarget.setAttribute('aria-pressed', 'true');
          draw();
        }
      }, h('i', { style: { background: key === 'peach' ? c.patch : c.base } }), c.name));
    });
    const input = h('input', { class: 'name-input', id: 'petName', maxlength: 12, placeholder: 'Mochi', autocomplete: 'off', enterkeyhint: 'done' });
    draw();
    root.replaceChildren(h('form', {
      class: 'card adopt',
      onsubmit: (e) => {
        e.preventDefault();
        Store.state.pet = newPet(input.value.trim() || 'Mochi', coat);
        refresh();
        A.play('meow'); burst(null, null, 24);
        react('love', 'Hello! I am your kitten now. Here are 3 dried fish for me!');
        track('pet_adopt', { coat });
        render();
        window.scrollTo({ top: 0 });
      }
    },
      h('h1', { text: 'Meet your kitten!' }),
      h('p', { text: 'Earn ⭐ with times tables, then use them to look after your new friend.' }),
      preview, coats,
      h('label', { for: 'petName', text: 'What is your kitten’s name?' }), input,
      h('button', { class: 'btn big mint', type: 'submit' }, '🐾 Adopt')));
  }

  function meter(label, emoji, value, cls) {
    return h('div', { class: 'meter ' + cls },
      h('span', { class: 'meter-label' }, `${emoji} ${label}`),
      h('div', { class: 'meter-bar', role: 'meter', 'aria-label': label, 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(value)) },
        h('div', { class: 'meter-fill', style: { width: value + '%' } }),
        h('span', { class: 'meter-mark', style: { left: RULES.levelNeeds + '%' } })),
      h('span', { class: 'meter-num', text: Math.round(value) }));
  }

  function levelCard(p) {
    const max = p.level >= LEVELS.length;
    const from = LEVELS[p.level - 1];
    const to = max ? from : LEVELS[p.level];
    const pct = max ? 100 : Math.min(100, (p.affection - from) / (to - from) * 100);
    let hint = 'Top level! You are the best cat friend ever.';
    if (!max) {
      const need = [];
      if (p.affection < to) need.push(`${to - p.affection} more 💗`);
      if (p.health < RULES.levelNeeds) need.push(`health ${RULES.levelNeeds}+`);
      if (p.happy < RULES.levelNeeds) need.push(`happiness ${RULES.levelNeeds}+`);
      hint = `For level ${p.level + 1}: ${need.join(', ')}` + (REWARDS[p.level + 1] ? ` (unlocks ${REWARDS[p.level + 1]})` : '');
    }
    return h('div', { class: 'card pet-stats' },
      h('div', { class: 'meter love' },
        h('span', { class: 'meter-label' }, '💗 Affection'),
        h('div', { class: 'meter-bar' }, h('div', { class: 'meter-fill', style: { width: pct + '%' } })),
        h('span', { class: 'meter-num', text: max ? p.affection : `${p.affection}/${to}` })),
      meter('Health', '🍎', p.health, 'health'),
      meter('Happiness', '😊', p.happy, 'happy'),
      h('p', { class: 'hint', text: hint }));
  }

  function room(p) {
    const furniture = ITEMS.filter((i) => i.cat === 'furniture' && p.owned[i.id]);
    const face = mood || baseMood(p);
    return h('div', { class: 'room' },
      h('p', { class: 'speech', 'aria-live': 'polite', text: say || chatter(p) }),
      furniture.map((i) => h('img', { class: 'furn furn-' + i.id, src: icon(i), alt: i.name })),
      h('button', { class: 'kitten-btn mood-' + face + ' size-' + Math.min(4, Math.ceil(p.level / 2)), 'aria-label': `Cuddle ${p.name}`, onclick: cuddle },
        art({ coat: p.coat, mood: face, worn: Object.values(p.worn) })));
  }

  function basket(p) {
    const items = ITEMS.filter((i) => (i.cat === 'food' || i.cat === 'medicine') ? p.bag[i.id] > 0 : i.cat === 'toy' && p.owned[i.id]);
    return h('div', { class: 'card basket' },
      h('h2', { text: '🧺 Basket' }),
      items.length
        ? h('div', { class: 'basket-row' }, items.map((i) => h('button', { class: 'basket-item', dataset: { id: i.id }, onclick: () => useItem(i.id) },
          h('img', { src: icon(i), alt: '', width: 48, height: 48 }),
          h('span', { text: i.name }),
          i.cat === 'toy' ? h('b', { class: 'count play', text: 'Play' }) : h('b', { class: 'count', text: '×' + p.bag[i.id] }))))
        : h('p', { class: 'hint', text: 'Your basket is empty. Visit the shop below!' }),
      items.length ? h('p', { class: 'hint', text: `Tap to use. Treats today: ${p.day.treats} of ${RULES.treatsPerDay}.` }) : null);
  }

  function wardrobe(p) {
    const items = LEVEL_OUTFITS.filter((o) => p.level >= o.level).concat(ITEMS.filter((i) => i.cat === 'outfit' && p.owned[i.id]));
    if (!items.length) return null;
    return h('div', { class: 'card basket wardrobe' },
      h('h2', { text: '👒 Wardrobe' }),
      h('div', { class: 'basket-row' }, items.map((o) => {
        const on = p.worn[o.slot] === o.id;
        return h('button', { class: 'basket-item' + (on ? ' on' : ''), dataset: { id: o.id }, 'aria-pressed': on ? 'true' : 'false', onclick: () => toggleWear(o) },
          h('img', { src: icon(o), alt: '', width: 48, height: 48 }),
          h('span', { text: o.name }),
          h('b', { class: 'count' + (on ? ' play' : ''), text: on ? '✓ On' : 'Wear' }));
      })));
  }

  function effects(i) {
    if (i.cat === 'furniture' || i.cat === 'outfit') return `+${i.love} 💗`;
    return [i.health ? '🍎' : '', i.happy ? '😊' : '', '💗'].join('');
  }

  function shop(p) {
    const grid = h('div', { class: 'shop-grid' }, ITEMS.filter((i) => i.cat === shopTab).map((i) => {
      const have = !!p.owned[i.id];
      return h('button', {
        class: 'shop-item' + (have ? ' have' : '') + (!have && Store.state.stars < i.price ? ' short' : ''),
        dataset: { id: i.id }, disabled: !!have, onclick: () => confirmBuy(i)
      },
        h('img', { src: icon(i), alt: '', width: 56, height: 56 }),
        h('span', { class: 'shop-name', text: i.name }),
        h('span', { class: 'shop-effect', text: effects(i) }),
        h('span', { class: 'price', text: have ? '✓ Yours' : `${i.price} ⭐` }));
    }));
    return h('div', { class: 'card shop' },
      h('div', { class: 'shop-head' }, h('h2', { text: '🛍️ Cat Shop' }), h('span', { class: 'badge', text: `You have ${Store.state.stars} ⭐` })),
      h('div', { class: 'seg', role: 'group', 'aria-label': 'Shop section' }, CATEGORIES.map(([key, label]) =>
        h('button', { class: key === shopTab ? 'on' : '', 'aria-pressed': key === shopTab ? 'true' : 'false',
          onclick: () => { shopTab = key; A.play('tap'); render(); } }, label))),
      grid,
      h('p', { class: 'hint', text: 'Earn ⭐: finish a lesson, take a test, fix 3 mistakes, or get 5 practice answers right first time.' }));
  }

  function render() {
    const p = Store.state.pet;
    if (!p) return adoptScreen();
    const y = window.scrollY;
    root.replaceChildren(
      h('div', { class: 'pet-head' },
        h('h1', { text: p.name }),
        h('span', { class: 'badge', text: `Level ${p.level} · ${TITLES[p.level - 1]}` })),
      ...[room(p), basket(p), wardrobe(p), levelCard(p), shop(p)].filter(Boolean));
    window.scrollTo({ top: y });
  }

  function mount(el) { root = el; }
  function show() {
    mood = null; say = ''; clearTimeout(moodTimer);
    const p = refresh();
    if (say && isSick(p)) say = '';              // the sniffles message matters more than the welcome
    if (say) react('love', say);
    render();
  }

  window.MPet = { mount, show };
})();
