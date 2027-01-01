/* Discord archive clone — UI: search, pins, lightbox, profiles, events, boot */
(() => {
  'use strict';
  const DC = window.DC;
  const { S, esc, escReg, $, user, initial, searchSnippet, highlight } = DC;

  let panelMode = null;
  let toastTimer = 0;
  const lb = { list: [], idx: 0 };

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
  }

  // ---------- search ----------
  function buildSearchIndex() {
    S.search = S.msgs.map(m => {
      const parts = [];
      if (m.c) parts.push(m.c);
      if (m.att) m.att.forEach(a => { parts.push(a.n || ''); if (a.tx) parts.push(a.tx.slice(0, 400)); });
      if (m.emb) m.emb.forEach(e => parts.push(e.ti || '', e.d || '', e.u || ''));
      if (m.snap) m.snap.forEach(s => {
        if (s.c) parts.push(s.c);
        if (s.att) s.att.forEach(a => parts.push(a.n || ''));
        if (s.emb) s.emb.forEach(e => parts.push(e.ti || '', e.d || '', e.u || ''));
      });
      if (m.t === 3) parts.push('звонок');
      if (m.t === 6) parts.push('закреплено');
      const u = user(m.a);
      return {
        m,
        text: parts.join(' \n ').replace(/\s+/g, ' ').toLowerCase(),
        uname: ((u.username || '') + ' ' + (u.display || '')).toLowerCase()
      };
    });
  }

  function runSearch(q) {
    const raw = q.trim().toLowerCase();
    if (raw.length < 2) return null;
    const toks = raw.split(/\s+/).filter(Boolean);
    const from = [], terms = [];
    toks.forEach(t => { if (t.startsWith('from:')) from.push(t.slice(5)); else terms.push(t); });
    const res = [];
    for (const e of S.search) {
      if (from.length && !from.every(f => e.uname.includes(f))) continue;
      if (terms.length && !terms.every(t => e.text.includes(t))) continue;
      res.push(e.m);
    }
    return { res, terms };
  }

  function resItemHtml(m, terms) {
    const u = user(m.a);
    const av = u.avatar
      ? '<img class="res-av" src="' + esc(u.avatar) + '" alt="" loading="lazy">'
      : '<span class="res-av av-fallback" style="background:' + u.color + '">' + esc(initial(u)) + '</span>';
    return '<button class="res" data-jump="' + esc(m.id) + '">' +
      '<div class="res-top">' + av +
      '<span class="res-name" style="color:' + u.color + '">' + esc(u.display || u.username) + '</span>' +
      '<span class="res-time">' + esc(DC.shortTs(m.ts)) + '</span></div>' +
      '<div class="res-text">' + highlight(searchSnippet(m), terms) + '</div></button>';
  }

  function openSearch(q) {
    const out = runSearch(q);
    if (!out) { if (panelMode === 'search') closePanel(); return; }
    openPanel('search', 'Поиск: «' + q.trim() + '»');
    const body = $('#sp-body');
    if (!out.res.length) {
      body.innerHTML = '<div class="sp-empty">По запросу ничего не найдено.<br>Попробуйте другие слова или <code>from:username</code>.</div>' +
        '<div class="sp-tip">Поиск идёт по тексту сообщений, подписям к файлам, пересланным сообщениям и ссылкам.</div>';
      return;
    }
    const shown = out.res.slice(0, 100);
    body.innerHTML = '<div class="sp-count">Найдено сообщений: ' + out.res.length +
      (out.res.length > shown.length ? ' · показаны первые ' + shown.length : '') + '</div>' +
      shown.map(m => resItemHtml(m, out.terms)).join('');
    body.scrollTop = 0;
  }

  function openPins() {
    openPanel('pins', 'Закреплённые сообщения');
    const body = $('#sp-body');
    const pins = S.msgs.filter(m => m.pin);
    document.querySelectorAll('.pin-item').forEach(x => x.remove());
    if (!pins.length) {
      body.innerHTML = '<div class="sp-empty">В этом чате пока нет закреплённых сообщений.</div>';
      return;
    }
    body.innerHTML = '<div class="sp-count">Закреплено: ' + pins.length + '</div>' + pins.map(m => {
      const u = user(m.a);
      const av = u.avatar
        ? '<img class="res-av" src="' + esc(u.avatar) + '" alt="" loading="lazy">'
        : '<span class="res-av av-fallback" style="background:' + u.color + '">' + esc(initial(u)) + '</span>';
      const text = searchSnippet(m).replace(/\s+/g, ' ').trim();
      const cut = text.length > 600 ? text.slice(0, 600) + '…' : text;
      return '<button class="pin-item" data-jump="' + esc(m.id) + '">' +
        '<div class="pin-top">' + av +
        '<span class="pin-name" style="color:' + u.color + '">' + esc(u.display || u.username) + '</span>' +
        '<span class="pin-date">' + esc(DC.shortTs(m.ts)) + '</span></div>' +
        '<div class="pin-text">' + esc(cut) + '</div>' +
        '<span class="pin-open">Перейти к сообщению</span></button>';
    }).join('');
    body.scrollTop = 0;
  }

  function openPanel(mode, title) {
    panelMode = mode;
    $('#sp-title').textContent = title || '';
    $('#side-panel').hidden = false;
    $('#btn-pins').classList.toggle('on', mode === 'pins');
  }

  function closePanel() {
    panelMode = null;
    $('#side-panel').hidden = true;
    $('#btn-pins').classList.remove('on');
    const si = $('#search-input');
    if (si) si.value = '';
  }

  // ---------- jump ----------
  function jumpTo(mid, instant) {
    const els = document.querySelectorAll('[data-mid]');
    let el = null;
    for (const x of els) { if (x.getAttribute('data-mid') === String(mid)) { el = x; break; } }
    if (!el) { toast('Сообщение не найдено в архиве'); return; }
    el.scrollIntoView({ block: 'center', behavior: instant ? 'auto' : 'smooth' });
    el.classList.remove('flash');
    void el.offsetWidth;
    el.classList.add('flash');
  }

  function onScroll() {
    const el = $('#chat-body');
    const far = el.scrollHeight - el.scrollTop - el.clientHeight > 400;
    $('#jump-present').hidden = !far;
  }

  // ---------- lightbox ----------
  function openLightbox(key, idx) {
    const list = S.galleries.get(key) || [];
    if (!list.length) return;
    lb.list = list;
    lb.idx = Math.max(0, Math.min(Number(idx) || 0, list.length - 1));
    updateLightbox();
    $('#lightbox').hidden = false;
  }

  function updateLightbox() {
    const it = lb.list[lb.idx];
    if (!it) return;
    const img = $('#lb-img');
    img.src = it.src;
    img.alt = it.name || '';
    $('#lb-name').textContent = it.name || 'изображение';
    $('#lb-size').textContent = it.size ? DC.fmtSize(it.size) : '';
    const dl = $('#lb-download');
    dl.href = it.src;
    dl.setAttribute('download', it.name || 'image');
    $('#lb-open').href = it.src;
    $('#lb-counter').textContent = lb.list.length > 1 ? (lb.idx + 1) + ' / ' + lb.list.length : '';
    $('#lb-prev').hidden = lb.list.length < 2;
    $('#lb-next').hidden = lb.list.length < 2;
  }

  function closeLightbox() {
    $('#lightbox').hidden = true;
    const img = $('#lb-img');
    img.removeAttribute('src');
    img.alt = '';
  }

  function stepLightbox(d) {
    if (lb.list.length < 2) return;
    lb.idx = (lb.idx + d + lb.list.length) % lb.list.length;
    updateLightbox();
  }

  // ---------- profile popover ----------
  function openProfile(uid, anchor) {
    const u = user(uid);
    const pop = $('#profile-pop');
    pop.innerHTML =
      '<div class="pp-banner" style="background:linear-gradient(135deg,' + u.color + ' 0%, #1e1f22 100%)"></div>' +
      '<div class="pp-body"><div class="pp-av">' + DC.avatarInner(u) + '</div>' +
      '<div class="pp-name">' + esc(u.display || u.username) + '</div>' +
      '<div class="pp-user">@' + esc(u.username || '') + '</div>' +
      (u.bot ? '<div class="pp-tag"><span class="msg-bot">Бот</span></div>' : '') +
      '<div class="pp-div"></div>' +
      '<div class="pp-label">ID</div><div class="pp-val">' + esc(u.id) + '</div>' +
      '<div class="pp-note">' + (String(uid) === String(S.meta.me) ? 'Это ваш профиль в архиве.' : (u.bot ? 'Бот из этой переписки.' : 'Участник переписки.')) + '</div>' +
      '</div>';
    pop.hidden = false;
    const r = anchor.getBoundingClientRect();
    const pw = pop.offsetWidth || 300, ph = pop.offsetHeight || 300;
    let left = r.left, top = r.bottom + 8;
    if (left + pw > window.innerWidth - 8) left = window.innerWidth - pw - 8;
    if (left < 8) left = 8;
    if (top + ph > window.innerHeight - 8) top = Math.max(8, r.top - ph - 8);
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }

  function closeProfile() {
    const pop = $('#profile-pop');
    if (!pop.hidden) pop.hidden = true;
  }

  // ---------- events ----------
  function onKey(e) {
    if (e.key === 'Escape') {
      if (!$('#lightbox').hidden) { closeLightbox(); return; }
      if (!$('#profile-pop').hidden) { closeProfile(); return; }
      if (panelMode && document.activeElement !== $('#search-input')) { closePanel(); return; }
    }
    if (!$('#lightbox').hidden) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); stepLightbox(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); stepLightbox(1); }
    }
  }

  function handleClick(e) {
    const t = e.target;
    if (!t || !t.closest) return;

    // lightbox open: handle its own controls
    if (!$('#lightbox').hidden) {
      if (t.closest('#lb-close')) { closeLightbox(); return; }
      if (t.closest('#lb-prev')) { stepLightbox(-1); return; }
      if (t.closest('#lb-next')) { stepLightbox(1); return; }
      if (t.closest('#lb-download') || t.closest('#lb-open')) return; // let links work
      if (t.id === 'lightbox' || t.id === 'lb-stage') { closeLightbox(); return; }
      if (t.id !== 'lb-img' && !t.closest('.lb-btn') && !t.closest('.lb-nav')) closeLightbox();
      return;
    }

    if (!t.closest('#profile-pop')) closeProfile();

    const toastEl = t.closest('[data-toast]');
    if (toastEl) { toast(toastEl.getAttribute('data-toast')); return; }

    const dmEl = t.closest('[data-dm]');
    if (dmEl) {
      const id = dmEl.getAttribute('data-dm');
      if (id !== String(S.meta.peer)) toast('В архиве сохранена только переписка с ' + (user(S.meta.peer).display || 'GeimerDanikHack'));
      return;
    }

    const uidEl = t.closest('[data-uid]');
    if (uidEl) { openProfile(uidEl.getAttribute('data-uid'), uidEl); return; }

    const jumpEl = t.closest('[data-jump]');
    if (jumpEl) { jumpTo(jumpEl.getAttribute('data-jump'), false); return; }

    const galEl = t.closest('[data-gal]');
    if (galEl) { openLightbox(galEl.getAttribute('data-gal'), galEl.getAttribute('data-gi')); return; }

    const spoiler = t.closest('.spoiler');
    if (spoiler) { spoiler.classList.toggle('revealed'); return; }

    const rxEl = t.closest('[data-rx]');
    if (rxEl) {
      const em = rxEl.getAttribute('data-rx') || 'эмодзи';
      toast('Реакция из архива: ' + em + ' ×' + (rxEl.getAttribute('data-rxn') || '1'));
      return;
    }

    const btnEl = t.closest('[data-btn]');
    if (btnEl) {
      toast('Кнопка «' + btnEl.getAttribute('data-btn') + '» из архива Discord — действие недоступно');
      return;
    }

    const toolEl = t.closest('[data-tool]');
    if (toolEl) {
      const why = { react: 'Добавление реакций', reply: 'Ответы', more: 'Дополнительные действия' }[toolEl.getAttribute('data-tool')] || 'Действие';
      toast(why + ' — недоступно в архиве, только просмотр');
      return;
    }

    if (t.closest('#composer-input') || t.closest('#comp-plus')) {
      toast('Отправка сообщений отключена — это архив переписки');
      return;
    }

    if (t.closest('#sb-search-btn')) {
      const si = $('#search-input');
      if (si) { si.focus(); si.select(); }
      return;
    }

    if (t.closest('#sp-close')) { closePanel(); return; }
  }

  // ---------- init ----------
  function init(data) {
    S.data = data;
    S.users = data.users || {};
    S.files = data.files || {};
    S.meta = data.meta || {};
    S.msgs = data.messages || [];
    S.byId = new Map(S.msgs.map(m => [m.id, m]));
    DC.renderSidebar();
    DC.renderHeader();
    DC.renderAll();
    buildSearchIndex();
    $('#boot').hidden = true;

    const body = $('#chat-body');
    body.scrollTop = 0;
    onScroll();

    const m = /^#m=(\d+)$/.exec(location.hash || '');
    if (m && S.byId.has(m[1])) {
      requestAnimationFrame(() => requestAnimationFrame(() => jumpTo(m[1], true)));
    }
  }

  function boot() {
    document.addEventListener('click', handleClick);
    document.addEventListener('keydown', onKey);

    $('#btn-pins').addEventListener('click', () => {
      if (panelMode === 'pins') { closePanel(); return; }
      const si = $('#search-input');
      if (si) si.value = '';
      openPins();
    });

    const si = $('#search-input');
    si.addEventListener('input', () => {
      const q = si.value;
      if (q.trim().length >= 2) openSearch(q);
      else if (panelMode === 'search') closePanel();
    });
    si.addEventListener('keydown', e => {
      if (e.key === 'Escape') { si.value = ''; closePanel(); si.blur(); }
      if (e.key === 'Enter') { e.preventDefault(); if (si.value.trim().length >= 2) openSearch(si.value); }
    });

    $('#chat-body').addEventListener('scroll', onScroll, { passive: true });
    $('#jump-present').addEventListener('click', () => {
      const b = $('#chat-body');
      b.scrollTo({ top: b.scrollHeight, behavior: 'smooth' });
    });
    window.addEventListener('resize', () => { onScroll(); closeProfile(); });

    fetch('data/archive.json')
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(init)
      .catch(err => {
        const bt = $('#boot-text');
        if (bt) bt.textContent = 'Не удалось загрузить архив переписки (' + (err && err.message ? err.message : err) + '). Обновите страницу или проверьте соединение.';
      });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
