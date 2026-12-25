/* Meowtiply — app shell: routing, navigation, settings drawer, PWA install and service worker */
(function () {
  'use strict';
  const { Store, toast, closeModal, track } = window.MUI;
  const A = window.MAudio;

  A.setEnabledGetter(() => Store.settings.sfx);

  const views = {
    learn: document.getElementById('view-learn'),
    practice: document.getElementById('view-practice'),
    test: document.getElementById('view-test'),
    kitten: document.getElementById('view-kitten')
  };
  window.MLearn.mount(views.learn);
  window.MPet.mount(views.kitten);
  const practice = window.MQuiz.createQuiz(views.practice, 'practice');
  const test = window.MQuiz.createQuiz(views.test, 'test');
  let current = null;

  /* ---------- Routing (#learn, #learn/3, #practice, #practice/3, #test, #kitten) ---------- */
  function route() {
    const [name, arg] = (location.hash.replace('#', '') || 'learn').split('/');
    const view = views[name] ? name : 'learn';
    const num = parseInt(arg, 10);
    const table = num >= 1 && num <= 10 ? num : null;

    Object.entries(views).forEach(([k, el]) => { el.hidden = k !== view; });
    document.querySelectorAll('.nav-item').forEach((a) => {
      const on = a.dataset.nav === view;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });

    if (view !== 'practice') practice.leave();
    if (view !== 'test') test.leave();
    A.stopSpeech();
    closeModal();

    if (view === 'learn') window.MLearn.show(table);
    else if (view === 'practice') practice.setup(table);
    else if (view === 'test') test.setup(table);
    else window.MPet.show();

    if (current !== view) window.scrollTo({ top: 0 });
    current = view;
  }
  window.addEventListener('hashchange', route);

  /* ---------- Stars ---------- */
  const starTotal = document.getElementById('starTotal');
  function renderStars() { starTotal.textContent = Store.state.stars; }
  document.addEventListener('store:change', renderStars);
  renderStars();

  /* ---------- Settings drawer ---------- */
  const drawer = document.getElementById('settings');
  const scrim = document.getElementById('scrim');
  const settingsBtn = document.getElementById('settingsBtn');

  function openDrawer(open) {
    drawer.classList.toggle('open', open);
    drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    settingsBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    scrim.hidden = !open;
    if (open) drawer.querySelector('button').focus();
    else settingsBtn.focus();
  }
  settingsBtn.addEventListener('click', () => { A.play('tap'); openDrawer(true); });
  document.getElementById('settingsClose').addEventListener('click', () => openDrawer(false));
  scrim.addEventListener('click', () => openDrawer(false));

  function syncSettings() {
    drawer.querySelectorAll('.seg[data-setting]').forEach((seg) => {
      const key = seg.dataset.setting;
      const val = String(Store.settings[key]);
      seg.querySelectorAll('button').forEach((b) => {
        const on = b.dataset.value === val;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    });
  }
  drawer.querySelectorAll('.seg[data-setting]').forEach((seg) => {
    seg.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const key = seg.dataset.setting;
      let v = b.dataset.value;
      if (v === 'true') v = true; else if (v === 'false') v = false;
      Store.setSetting(key, v);
      syncSettings();
      A.play('tap');
      track('setting_change', { setting: key, value: String(v) });
      // Re-render the visible screen when chant display changes (but never interrupt a quiz)
      if ((key === 'showZh' || key === 'showPinyin') && !practice.isActive() && !test.isActive()) {
        const keepScroll = window.scrollY; route(); window.scrollTo({ top: keepScroll });
      }
    });
  });
  syncSettings();

  let resetArmed = false;
  const resetBtn = document.getElementById('resetBtn');
  resetBtn.addEventListener('click', () => {
    if (!resetArmed) {
      resetArmed = true;
      resetBtn.textContent = 'Tap again to confirm';
      resetBtn.classList.add('danger');
      setTimeout(() => { resetArmed = false; resetBtn.textContent = 'Reset progress'; resetBtn.classList.remove('danger'); }, 3500);
      return;
    }
    resetArmed = false;
    Store.reset();
    resetBtn.textContent = 'Reset progress';
    resetBtn.classList.remove('danger');
    toast('Progress reset. Fresh start! 🐾');
    openDrawer(false);
    route();
  });

  /* ---------- Modal ---------- */
  document.getElementById('modalClose').addEventListener('click', closeModal);
  document.getElementById('modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });

  /* ---------- Keyboard ---------- */
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Escape') {
      if (!document.getElementById('modal').hidden) closeModal();
      else if (drawer.classList.contains('open')) openDrawer(false);
      return;
    }
    if (drawer.classList.contains('open') || !document.getElementById('modal').hidden) return;
    if (current === 'practice' && practice.onKey(e)) { e.preventDefault(); return; }
    if (current === 'test' && test.onKey(e)) { e.preventDefault(); return; }
    if (current === 'learn') window.MLearn.onKey(e);
  });

  // Unlock Web Audio on the first interaction (required on iOS)
  document.addEventListener('pointerdown', function unlock() { A.unlock(); document.removeEventListener('pointerdown', unlock); });

  /* ---------- PWA: install prompt + service worker ---------- */
  let deferredPrompt = null;
  const installRow = document.getElementById('installRow');
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installRow.hidden = false;
  });
  document.getElementById('installBtn').addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    track('pwa_install_prompt', { outcome: choice.outcome });
    deferredPrompt = null;
    installRow.hidden = true;
  });
  window.addEventListener('appinstalled', () => { installRow.hidden = true; toast('Meowtiply is installed! 🐱'); });

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').then((reg) => {
        reg.addEventListener('updatefound', () => {
          const sw = reg.installing;
          sw && sw.addEventListener('statechange', () => {
            if (sw.state === 'installed' && navigator.serviceWorker.controller) {
              toast('A new version of Meowtiply is ready. Reopen the app to update!');
            }
          });
        });
      }).catch(() => { /* offline support unavailable */ });
    });
  }

  route();
})();
