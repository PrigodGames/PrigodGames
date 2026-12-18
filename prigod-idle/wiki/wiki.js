// Prigod Idle Wiki: spoilers that open on a click, the Contents box toggle, sortable tables,
// the search box with suggestions, the search results page, Random page and the phone menu.
(() => {
  const pages = window.WIKI_PAGES || [];  // [title, href, kind, summary]

  // Spoilers
  const reveal = (el) => {
    el.classList.add('shown');
    el.setAttribute('aria-label', 'Spoiler');
    el.removeAttribute('role');
    el.removeAttribute('tabindex');
  };
  document.querySelectorAll('.spoiler').forEach((el) => {
    el.addEventListener('click', () => reveal(el));
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); reveal(el); }
    });
  });

  // Contents box
  document.querySelectorAll('.toc-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const box = btn.closest('.toc');
      const closed = box.classList.toggle('closed');
      btn.textContent = closed ? 'show' : 'hide';
      btn.setAttribute('aria-expanded', String(!closed));
    });
  });

  // Sortable tables: a click on a header sorts by that column, a second click reverses it.
  const cellValue = (row, i) => {
    const t = (row.cells[i] ? row.cells[i].dataset.sort || row.cells[i].textContent : '').trim();
    const n = parseFloat(t.replace(/[^0-9.\-]/g, ''));
    return /^[+\-]?\d/.test(t) && !Number.isNaN(n) ? n : t.toLowerCase();
  };
  document.querySelectorAll('table.sortable').forEach((table) => {
    const body = table.tBodies[0];
    table.querySelectorAll('thead th').forEach((th, i) => {
      th.setAttribute('aria-sort', 'none');
      th.tabIndex = 0;
      const sort = () => {
        const asc = th.getAttribute('aria-sort') !== 'ascending';
        table.querySelectorAll('thead th').forEach((o) => o.setAttribute('aria-sort', 'none'));
        th.setAttribute('aria-sort', asc ? 'ascending' : 'descending');
        const rows = Array.from(body.rows);
        rows.sort((a, b) => {
          const x = cellValue(a, i);
          const y = cellValue(b, i);
          const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y));
          return asc ? c : -c;
        });
        rows.forEach((r) => body.appendChild(r));
      };
      th.addEventListener('click', sort);
      th.addEventListener('keydown', (e) => { if (e.key === 'Enter') sort(); });
    });
  });

  // Search
  const score = (p, q) => {
    const t = p[0].toLowerCase();
    if (t === q) return 0;
    if (t.startsWith(q)) return 1;
    if (t.split(/[\s:-]+/).some((w) => w.startsWith(q))) return 2;
    if (t.includes(q)) return 3;
    if ((p[3] || '').toLowerCase().includes(q)) return 4;
    // p[4]: a Relic's build tags ("Crit Poison Thorns"), so a search for a build finds its Relics.
    if ((p[4] || '').toLowerCase().includes(q)) return 5;
    return -1;
  };
  const find = (q) => pages
    .map((p) => [score(p, q), p])
    .filter(([s]) => s >= 0)
    .sort((a, b) => a[0] - b[0] || a[1][0].localeCompare(b[1][0]))
    .map(([, p]) => p);

  document.querySelectorAll('.wk-search').forEach((form) => {
    const input = form.querySelector('input');
    const list = form.querySelector('.wk-suggest');
    let active = -1;
    const draw = () => {
      const q = input.value.trim().toLowerCase();
      active = -1;
      if (!q) { list.hidden = true; list.innerHTML = ''; return; }
      const hits = find(q).slice(0, 8);
      list.innerHTML = '';
      hits.forEach((p) => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = p[1];
        a.textContent = p[0];
        if (p[2]) {
          const s = document.createElement('small');
          s.textContent = p[2];
          a.appendChild(s);
        }
        li.appendChild(a);
        list.appendChild(li);
      });
      list.hidden = hits.length === 0;
    };
    input.addEventListener('input', draw);
    input.addEventListener('keydown', (e) => {
      const links = list.querySelectorAll('a');
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (!links.length) return;
        e.preventDefault();
        active = (active + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
        links.forEach((l, i) => l.classList.toggle('active', i === active));
      } else if (e.key === 'Escape') {
        list.hidden = true;
      }
    });
    form.addEventListener('submit', (e) => {
      const links = list.querySelectorAll('a');
      const q = input.value.trim().toLowerCase();
      const exact = pages.find((p) => p[0].toLowerCase() === q);
      if (active >= 0 && links[active]) { e.preventDefault(); location.href = links[active].href; }
      else if (exact) { e.preventDefault(); location.href = exact[1]; }
    });
    document.addEventListener('click', (e) => { if (!form.contains(e.target)) list.hidden = true; });
  });

  // Search results page
  const out = document.querySelector('[data-search-results]');
  if (out) {
    const q = (new URLSearchParams(location.search).get('q') || '').trim();
    const head = document.querySelector('[data-search-for]');
    const hits = q ? find(q.toLowerCase()) : [];
    head.textContent = q ? `${hits.length} results for "${q}".` : 'Type a word into the search box above.';
    hits.forEach((p) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = p[1];
      a.textContent = p[0];
      const meta = document.createElement('span');
      meta.className = 'sr-meta';
      meta.textContent = [p[2], p[3]].filter(Boolean).join(': ');
      li.append(a, meta);
      out.appendChild(li);
    });
    const box = document.querySelector('.wk-search input');
    if (box) box.value = q;
  }

  // Random page
  document.querySelectorAll('[data-random]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const pool = pages.filter((p) => p[2] && p[2] !== 'Category');
      if (pool.length) location.href = pool[Math.floor(Math.random() * pool.length)][1];
    });
  });

  // Phone menu
  const menu = document.querySelector('.wk-menu');
  const side = document.getElementById('wk-side');
  if (menu && side) {
    menu.addEventListener('click', () => {
      const open = side.classList.toggle('open');
      menu.setAttribute('aria-expanded', String(open));
    });
  }
})();

// Ticks: the reader marks the Relics, heroes, pets and achievements they have. They are saved in
// this browser under the game's own ids ("relic:ev:pirates:1"), so a new build of the wiki keeps them.
(() => {
  const KEY = 'prigod-wiki-ticks-v1';
  const GROUP = { relics: 'relic', heroes: 'hero', pets: 'pet', achievements: 'ach', curios: 'curio', fish: 'fish' };
  let canSave = true;
  const load = () => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || '{}');
      return v && typeof v === 'object' ? v : {};
    } catch (e) { canSave = false; return {}; }
  };
  const state = load();
  state.own = state.own && typeof state.own === 'object' ? state.own : {};
  state.hide = state.hide && typeof state.hide === 'object' ? state.hide : {};
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); canSave = true; } catch (e) { canSave = false; }
    const warn = document.querySelector('[data-own-warn]');
    if (warn) warn.hidden = canSave;
  };

  // Gallery tiles get a tick box in their corner, outside the link so a tick never opens the page.
  document.querySelectorAll('li[data-own]').forEach((li) => {
    const label = document.createElement('label');
    label.className = 'own-tick';
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.dataset.own = li.dataset.own;
    box.setAttribute('aria-label', 'Owned: ' + (li.textContent || '').trim());
    label.appendChild(box);
    li.prepend(label);
  });

  const boxes = () => document.querySelectorAll('input[data-own]');
  const holder = (box) => box.closest('li[data-own], li[data-own-row], tr.own-row') || null;
  const paint = () => {
    boxes().forEach((box) => {
      const on = !!state.own[box.dataset.own];
      box.checked = on;
      const h = holder(box);
      if (h) h.classList.toggle('is-owned', on);
    });
    document.querySelectorAll('[data-own-bar]').forEach((bar) => {
      const prefix = GROUP[bar.dataset.ownBar] + ':';
      const scope = bar.parentElement;
      const keys = new Set();
      scope.querySelectorAll('input[data-own]').forEach((b) => {
        if (b.dataset.own.startsWith(prefix)) keys.add(b.dataset.own);
      });
      let n = 0;
      keys.forEach((k) => { if (state.own[k]) n += 1; });
      const count = bar.querySelector('.own-count');
      if (count) count.textContent = `${n} of ${keys.size} ticked`;
    });
    const sum = document.querySelector('[data-own-summary]');
    const all = document.getElementById('own-keys');
    if (sum && all) {
      const keys = JSON.parse(all.textContent);
      const names = { relic: 'Relics', hero: 'Heroes', pet: 'Pets', curio: 'Curios', fish: 'Fish', ach: 'Achievements' };
      sum.innerHTML = '';
      Object.keys(names).forEach((k) => {
        const ids = keys[k] || [];
        const n = ids.filter((id) => state.own[k + ':' + id]).length;
        const row = document.createElement('div');
        row.className = 'own-sum-row';
        const name = document.createElement('span');
        name.textContent = names[k];
        const bar = document.createElement('progress');
        bar.max = ids.length || 1;
        bar.value = n;
        const num = document.createElement('span');
        num.className = 'num';
        num.textContent = `${n} of ${ids.length}`;
        row.append(name, bar, num);
        sum.appendChild(row);
      });
    }
  };

  // The bar over a gallery or list: the count plus a switch that hides what is ticked.
  document.querySelectorAll('[data-own-bar]').forEach((bar) => {
    const g = bar.dataset.ownBar;
    const count = document.createElement('span');
    count.className = 'own-count';
    const label = document.createElement('label');
    const hide = document.createElement('input');
    hide.type = 'checkbox';
    hide.checked = !!state.hide[g];
    label.append(hide, ' Hide ticked');
    const link = document.createElement('a');
    link.href = 'my-checklist.html';
    link.textContent = 'My checklist';
    bar.append(count, label, link);
    bar.hidden = false;
    const scope = bar.parentElement;
    const apply = () => scope.classList.toggle('own-hide-' + g, hide.checked);
    hide.addEventListener('change', () => { state.hide[g] = hide.checked; save(); apply(); });
    apply();
  });

  document.addEventListener('change', (e) => {
    const box = e.target;
    if (!(box instanceof HTMLInputElement) || !box.dataset.own) return;
    if (box.checked) state.own[box.dataset.own] = 1;
    else delete state.own[box.dataset.own];
    save();
    paint();
  });

  // Backup on the My checklist page: Export makes a code that holds every tick. Import adds a code's ticks.
  const code = document.querySelector('[data-own-code]');
  const msg = document.querySelector('[data-own-msg]');
  const say = (t) => { if (msg) msg.textContent = t; };
  const exportBtn = document.querySelector('[data-own-export]');
  const copyBtn = document.querySelector('[data-own-copy]');
  if (exportBtn && code) {
    exportBtn.addEventListener('click', () => {
      code.value = 'PIW1:' + btoa(JSON.stringify(Object.keys(state.own)));
      code.select();
      if (copyBtn) copyBtn.hidden = false;
      say(`The code holds ${Object.keys(state.own).length} ticks.`);
    });
  }
  if (copyBtn && code) {
    copyBtn.addEventListener('click', () => {
      const done = () => say('Code copied.');
      if (navigator.clipboard) navigator.clipboard.writeText(code.value).then(done, () => say('Select the code and copy it by hand.'));
      else { code.select(); say('Select the code and copy it by hand.'); }
    });
  }
  const importBtn = document.querySelector('[data-own-import]');
  if (importBtn && code) {
    importBtn.addEventListener('click', () => {
      const raw = code.value.trim();
      try {
        if (!raw.startsWith('PIW1:')) throw new Error('prefix');
        const keys = JSON.parse(atob(raw.slice(5)));
        if (!Array.isArray(keys)) throw new Error('shape');
        let added = 0;
        keys.forEach((k) => { if (typeof k === 'string' && !state.own[k]) { state.own[k] = 1; added += 1; } });
        save();
        paint();
        say(`Imported. ${added} new ticks.`);
      } catch (e) {
        say('That is not a backup code from this wiki.');
      }
    });
  }
  const clearBtn = document.querySelector('[data-own-clear]');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (!window.confirm('Remove every tick? Export a backup first if you want to keep them.')) return;
      state.own = {};
      save();
      paint();
      say('All ticks removed.');
    });
  }

  if (!canSave) save();
  paint();
})();
