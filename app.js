(() => {
  'use strict';

  const POSES = Array.isArray(window.POSES) ? window.POSES : [];
  const CAT_ORDER = Array.isArray(window.CATEGORIES)
    ? window.CATEGORIES
    : [...new Set(POSES.map((p) => p.c))];
  const FAV_KEY = 'zvp-pose-guide-favs-v1';

  const el = (id) => document.getElementById(id);
  const els = {
    total: el('total'), q: el('q'), chips: el('chips'), count: el('count'),
    grid: el('grid'), empty: el('empty'), randomBtn: el('randomBtn'),
    installBtn: el('installBtn'), viewer: el('viewer'), vimg: el('vimg'),
    vname: el('vname'), vsub: el('vsub'), vcount: el('vcount'),
    back: el('back'), favBtn: el('favBtn'), prev: el('prev'), next: el('next'),
    flip: el('flip'), wake: el('wake'), stage: el('stage')
  };

  let favs = new Set();
  try {
    const raw = JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
    if (Array.isArray(raw)) favs = new Set(raw);
  } catch (e) { /* ignore */ }

  const state = {
    cat: '全部',
    q: '',
    list: [],
    pos: 0,
    flipped: false,
    wakeWanted: false,
    wakeLock: null
  };

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

  /* ---------------- chips ---------------- */

  function countCat(c) {
    if (c === '全部') return POSES.length;
    if (c === '收藏') {
      let n = 0;
      for (const p of POSES) if (favs.has(p.id)) n++;
      return n;
    }
    return POSES.filter((p) => p.c === c).length;
  }

  function renderChips() {
    const cats = ['全部', '收藏', ...CAT_ORDER.filter((c) => POSES.some((p) => p.c === c))];
    const frag = document.createDocumentFragment();
    for (const c of cats) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (state.cat === c ? ' active' : '');
      b.innerHTML = (c === '收藏' ? '★ 收藏' : esc(c)) + '<span class="num">' + countCat(c) + '</span>';
      b.addEventListener('click', () => {
        if (state.cat === c) return;
        state.cat = c;
        apply();
        window.scrollTo(0, 0);
      });
      frag.appendChild(b);
    }
    els.chips.replaceChildren(frag);
  }

  /* ---------------- list / grid ---------------- */

  function buildList() {
    const tokens = state.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    state.list = POSES.filter((p) => {
      if (state.cat === '收藏') {
        if (!favs.has(p.id)) return false;
      } else if (state.cat !== '全部' && p.c !== state.cat) {
        return false;
      }
      if (tokens.length) {
        const hay = (p.n + ' ' + p.a + ' ' + p.c + ' ' + p.id).toLowerCase();
        if (!tokens.every((t) => hay.includes(t))) return false;
      }
      return true;
    });
  }

  function renderGrid() {
    const frag = document.createDocumentFragment();
    state.list.forEach((p, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'card';
      b.dataset.i = String(i);
      if (favs.has(p.id)) b.dataset.fav = '1';
      b.innerHTML =
        '<div class="thumb">' +
          '<img src="' + esc(p.img) + '" alt="' + esc(p.n + ' ' + p.a) + '" loading="lazy" decoding="async">' +
          '<span class="mark">★</span>' +
        '</div>' +
        '<div class="meta">' +
          '<div class="nm">' + esc(p.n) + '</div>' +
          '<div class="sb"><span class="ang">' + esc(p.a) + '</span><span>' + esc(p.c) + '</span></div>' +
        '</div>';
      b.addEventListener('click', () => openViewer(i));
      frag.appendChild(b);
    });
    els.grid.replaceChildren(frag);
    els.empty.hidden = state.list.length > 0;
    els.count.textContent = state.list.length ? '共 ' + state.list.length + ' 张' : '';
  }

  function apply() {
    buildList();
    renderGrid();
    renderChips();
  }

  let qTimer = 0;
  els.q.addEventListener('input', () => {
    window.clearTimeout(qTimer);
    qTimer = window.setTimeout(() => {
      state.q = els.q.value;
      buildList();
      renderGrid();
    }, 110);
  });

  els.randomBtn.addEventListener('click', () => {
    if (!state.list.length) return;
    openViewer(Math.floor(Math.random() * state.list.length));
  });

  /* ---------------- viewer ---------------- */

  function showItem() {
    const p = state.list[state.pos];
    if (!p) return;
    els.vimg.src = p.img;
    els.vimg.alt = p.n + ' ' + p.a;
    els.vname.textContent = p.n;
    els.vsub.textContent = p.c + ' · ' + p.a;
    els.vcount.textContent = (state.pos + 1) + ' / ' + state.list.length;
    els.favBtn.textContent = favs.has(p.id) ? '★' : '☆';
    els.favBtn.classList.toggle('on', favs.has(p.id));
    els.vimg.classList.toggle('flip', state.flipped);
    els.flip.classList.toggle('on', state.flipped);

    els.vimg.classList.remove('swap');
    void els.vimg.offsetWidth;
    els.vimg.classList.add('swap');

    for (const d of [1, -1]) {
      const n = state.list[(state.pos + d + state.list.length) % state.list.length];
      if (n) { const im = new Image(); im.src = n.img; }
    }
  }

  function openViewer(i) {
    if (!state.list.length) return;
    state.pos = i;
    state.flipped = false;
    els.viewer.hidden = false;
    els.viewer.classList.remove('immersive');
    document.body.classList.add('noscroll');
    showItem();
    try { history.pushState({ poseView: 1 }, ''); } catch (e) { /* ignore */ }
  }

  function hideViewer() {
    if (els.viewer.hidden) return;
    els.viewer.hidden = true;
    document.body.classList.remove('noscroll');
    state.wakeWanted = false;
    if (state.wakeLock) {
      try { state.wakeLock.release(); } catch (e) { /* ignore */ }
      state.wakeLock = null;
    }
    els.wake.classList.remove('on');
    els.vimg.src = '';
    if (state.cat === '收藏') apply();
    else renderChips();
  }

  function requestClose() {
    if (history.state && history.state.poseView) history.back();
    else hideViewer();
  }

  window.addEventListener('popstate', () => {
    if (!els.viewer.hidden) hideViewer();
  });

  function go(d) {
    if (!state.list.length) return;
    state.pos = (state.pos + d + state.list.length) % state.list.length;
    state.flipped = false;
    showItem();
  }

  function toggleFav() {
    const p = state.list[state.pos];
    if (!p) return;
    if (favs.has(p.id)) favs.delete(p.id); else favs.add(p.id);
    try { localStorage.setItem(FAV_KEY, JSON.stringify([...favs])); } catch (e) { /* ignore */ }
    els.favBtn.textContent = favs.has(p.id) ? '★' : '☆';
    els.favBtn.classList.toggle('on', favs.has(p.id));
    const card = els.grid.querySelector('.card[data-i="' + state.pos + '"]');
    if (card) card.dataset.fav = favs.has(p.id) ? '1' : '0';
    renderChips();
  }

  els.back.addEventListener('click', requestClose);
  els.prev.addEventListener('click', () => go(-1));
  els.next.addEventListener('click', () => go(1));
  els.favBtn.addEventListener('click', toggleFav);
  els.flip.addEventListener('click', () => {
    state.flipped = !state.flipped;
    els.vimg.classList.toggle('flip', state.flipped);
    els.flip.classList.toggle('on', state.flipped);
  });

  /* ----- wake lock ----- */

  async function acquireWake() {
    if (!('wakeLock' in navigator)) {
      els.wake.textContent = '不支持';
      return;
    }
    try {
      state.wakeLock = await navigator.wakeLock.request('screen');
      els.wake.classList.add('on');
      state.wakeLock.addEventListener('release', () => {
        state.wakeLock = null;
        els.wake.classList.remove('on');
      });
    } catch (e) {
      els.wake.textContent = '不可用';
    }
  }

  els.wake.addEventListener('click', async () => {
    if (state.wakeLock) {
      state.wakeWanted = false;
      try { await state.wakeLock.release(); } catch (e) { /* ignore */ }
      state.wakeLock = null;
      els.wake.classList.remove('on');
    } else {
      state.wakeWanted = true;
      await acquireWake();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && state.wakeWanted && !els.viewer.hidden && !state.wakeLock) {
      acquireWake();
    }
  });

  /* ----- swipe + tap ----- */

  let px = 0, py = 0, ptime = 0, tracking = false;

  els.stage.addEventListener('pointerdown', (e) => {
    tracking = true;
    px = e.clientX; py = e.clientY; ptime = Date.now();
  });

  els.stage.addEventListener('pointerup', (e) => {
    if (!tracking) return;
    tracking = false;
    const dx = e.clientX - px;
    const dy = e.clientY - py;
    const dt = Date.now() - ptime;
    if (Math.abs(dx) >= 36 && Math.abs(dx) > Math.abs(dy)) {
      go(dx < 0 ? 1 : -1);
    } else if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && dt < 500) {
      els.viewer.classList.toggle('immersive');
    }
  });

  els.stage.addEventListener('pointercancel', () => { tracking = false; });

  document.addEventListener('keydown', (e) => {
    if (els.viewer.hidden) return;
    if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'Escape') requestClose();
    else if (e.key === 'f' || e.key === 'F') toggleFav();
  });

  /* ----- install prompt (PWA) ----- */

  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    els.installBtn.hidden = false;
  });
  els.installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    try { await deferredPrompt.userChoice; } catch (e) { /* ignore */ }
    deferredPrompt = null;
    els.installBtn.hidden = true;
  });
  window.addEventListener('appinstalled', () => { els.installBtn.hidden = true; });

  /* ----- service worker ----- */

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => { /* offline cache is optional */ });
    });
  }

  els.total.textContent = String(POSES.length);
  apply();
})();
