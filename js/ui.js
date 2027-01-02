/* Discord archive clone — UI: search, pins, lightbox, profiles, events, boot */
(() => {
  'use strict';
  const DC = window.DC;
  const { S, esc, escReg, $, user, avatarInner, clanTag, searchSnippet, highlight } = DC;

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

  function mmss(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  // ---------- text attachment modal ----------
  function openTxtModal(aid) {
    const a = S.txtMap.get(String(aid));
    if (!a) { toast('Файл недоступен в архиве'); return; }
    $('#txt-modal-name').textContent = a.n || 'файл';
    $('#txt-modal-size').textContent = DC.fmtSize(a.s || 0);
    const pre = $('#txt-modal-pre');
    pre.textContent = a.tx || '';
    pre.parentElement.scrollTop = 0;
    const dl = $('#txt-modal-dl');
    const url = a.fid ? S.files[a.fid] : null;
    if (url) {
      dl.href = url;
      dl.setAttribute('download', a.n || 'file');
      dl.hidden = false;
    } else {
      dl.hidden = true;
    }
    $('#txt-modal').hidden = false;
  }

  function closeTxtModal() {
    const m = $('#txt-modal');
    if (!m || m.hidden) return false;
    m.hidden = true;
    $('#txt-modal-pre').textContent = '';
    return true;
  }

  // ---------- voice messages / audio playback ----------
  function syncVm(vm, playing) {
    if (!vm) return;
    vm.classList.toggle('playing', !!playing);
    const btn = vm.querySelector('[data-vm-play]');
    if (!btn) return;
    btn.innerHTML = playing ? DC.ICON.pause : DC.ICON.playSm;
    btn.title = playing ? 'Пауза' : 'Воспроизвести';
    btn.setAttribute('aria-label', btn.title);
  }

  function vmBars(vm, ratio) {
    const bars = vm.querySelectorAll('.vm-wave i');
    const r = Math.max(0, Math.min(1, isFinite(ratio) ? ratio : 0));
    const n = Math.round(r * bars.length);
    bars.forEach((b, i) => b.classList.toggle('on', i < n));
    const wave = vm.querySelector('.vm-wave');
    if (wave) wave.setAttribute('aria-valuenow', String(Math.round(r * 100)));
  }

  function onMediaPlay(e) {
    const el = e.target;
    if (!el || (el.tagName !== 'AUDIO' && el.tagName !== 'VIDEO')) return;
    if (el.classList.contains('emb-gifv')) return;
    document.querySelectorAll('audio, video').forEach(o => {
      if (o !== el && !o.paused && !o.classList.contains('emb-gifv')) {
        try { o.pause(); } catch (_) { /* ignore */ }
      }
    });
    if (el.classList.contains('vm-audio')) syncVm(el.closest('.vm'), true);
  }

  function onMediaPause(e) {
    const el = e.target;
    if (el && el.classList && el.classList.contains('vm-audio')) syncVm(el.closest('.vm'), false);
  }

  function audioDuration(el) {
    if (isFinite(el.duration) && el.duration > 0) return el.duration;
    try {
      if (el.seekable && el.seekable.length && isFinite(el.seekable.end(0)) && el.seekable.end(0) > 0) return el.seekable.end(0);
    } catch (_) { /* ignore */ }
    return NaN;
  }

  function onMediaTime(e) {
    const el = e.target;
    if (!el || !el.classList || !el.classList.contains('vm-audio')) return;
    const vm = el.closest('.vm');
    if (!vm) return;
    const dur = audioDuration(el);
    if (isFinite(dur) && dur > 0) vmBars(vm, el.currentTime / dur);
  }

  function onMediaMeta(e) {
    const el = e.target;
    if (!el || !el.classList || !el.classList.contains('vm-audio')) return;
    const vm = el.closest('.vm');
    if (!vm) return;
    const dur = audioDuration(el);
    if (isFinite(dur) && dur > 0) {
      const d = vm.querySelector('.vm-dur');
      if (d) d.textContent = mmss(dur);
    }
  }

  function onMediaEnded(e) {
    const el = e.target;
    if (!el || !el.classList || !el.classList.contains('vm-audio')) return;
    const vm = el.closest('.vm');
    if (!vm) return;
    vmBars(vm, 0);
    syncVm(vm, false);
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
    const av = '<span class="res-av">' + avatarInner(u) + '</span>';
    return '<button class="res" data-jump="' + esc(m.id) + '">' +
      '<div class="res-top">' + av +
      '<span class="res-name" style="color:' + u.color + '">' + esc(u.display || u.username) + '</span>' + clanTag(u) +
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
      const av = '<span class="res-av">' + avatarInner(u) + '</span>';
      const text = searchSnippet(m).replace(/\s+/g, ' ').trim();
      const cut = text.length > 600 ? text.slice(0, 600) + '…' : text;
      return '<button class="pin-item" data-jump="' + esc(m.id) + '">' +
        '<div class="pin-top">' + av +
        '<span class="pin-name" style="color:' + u.color + '">' + esc(u.display || u.username) + '</span>' + clanTag(u) +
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
    const vid = $('#lb-video');
    if (it.video) {
      img.hidden = true;
      img.removeAttribute('src');
      img.alt = '';
      vid.hidden = false;
      if (vid.getAttribute('src') !== it.src) vid.src = it.src;
      const p = vid.play();
      if (p && p.catch) p.catch(() => { /* автозапуск может быть заблокирован */ });
    } else {
      if (vid) { vid.pause(); vid.hidden = true; vid.removeAttribute('src'); }
      img.hidden = false;
      img.src = it.src;
      img.alt = it.name || '';
    }
    $('#lb-name').textContent = it.name || (it.video ? 'видео' : 'изображение');
    $('#lb-size').textContent = it.size ? DC.fmtSize(it.size) : '';
    const dl = $('#lb-download');
    dl.href = it.src;
    dl.setAttribute('download', it.name || (it.video ? 'video.mp4' : 'image'));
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
    const vid = $('#lb-video');
    if (vid) {
      vid.pause();
      vid.removeAttribute('src');
      try { vid.load(); } catch (_) { /* ignore */ }
      vid.hidden = true;
    }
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
      '<div class="pp-body"><div class="pp-av">' + avatarInner(u) + '</div>' +
      '<div class="pp-name">' + esc(u.display || u.username) + clanTag(u) + '</div>' +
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
      if (closeTxtModal()) return;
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

    // text attachment modal: handles its own controls
    if (!$('#txt-modal').hidden) {
      if (t.closest('#txt-modal-close') || t.id === 'txt-modal') { closeTxtModal(); return; }
      if (t.closest('#txt-modal-dl')) return; // let the download link work
      if (!t.closest('.txt-modal-box')) { closeTxtModal(); return; }
      return;
    }

    // lightbox open: handle its own controls
    if (!$('#lightbox').hidden) {
      if (t.closest('#lb-close')) { closeLightbox(); return; }
      if (t.closest('#lb-prev')) { stepLightbox(-1); return; }
      if (t.closest('#lb-next')) { stepLightbox(1); return; }
      if (t.closest('#lb-download') || t.closest('#lb-open')) return; // let links work
      if (t.id === 'lightbox' || t.id === 'lb-stage') { closeLightbox(); return; }
      if (t.id !== 'lb-img' && t.id !== 'lb-video' && !t.closest('.lb-btn') && !t.closest('.lb-nav')) closeLightbox();
      return;
    }

    if (!t.closest('#profile-pop')) closeProfile();

    const toastEl = t.closest('[data-toast]');
    if (toastEl) { toast(toastEl.getAttribute('data-toast')); return; }

    const txtToggle = t.closest('[data-txt-toggle]');
    if (txtToggle) {
      const card = txtToggle.closest('.att-txt');
      if (card) {
        const collapsed = card.classList.toggle('collapsed');
        txtToggle.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        const label = collapsed ? 'Развернуть текст' : 'Свернуть текст';
        txtToggle.title = label;
        txtToggle.setAttribute('aria-label', label);
      }
      return;
    }

    const txtOpen = t.closest('[data-txt-open]');
    if (txtOpen) {
      const card = txtOpen.closest('.att-txt');
      if (card) openTxtModal(card.getAttribute('data-txt'));
      return;
    }

    const vmPlay = t.closest('[data-vm-play]');
    if (vmPlay) {
      const vm = vmPlay.closest('.vm');
      const au = vm && vm.querySelector('audio.vm-audio');
      if (!au) return;
      if (au.paused) {
        const p = au.play();
        if (p && p.catch) p.catch(() => { toast('Не удалось воспроизвести аудио'); syncVm(vm, false); });
      } else {
        au.pause();
      }
      return;
    }

    const vmSeek = t.closest('.vm-wave');
    if (vmSeek) {
      const vm = vmSeek.closest('.vm');
      const au = vm && vm.querySelector('audio.vm-audio');
      if (!au) return;
      const r = vmSeek.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
      const dur = audioDuration(au);
      if (isFinite(dur) && dur > 0) {
        au.currentTime = ratio * dur;
        vmBars(vm, ratio);
      }
      return;
    }

    const dmEl = t.closest('[data-dm]');
    if (dmEl) {
      const id = dmEl.getAttribute('data-dm');
      if (id !== String(S.meta.peer)) toast('В архиве сохранена только переписка с ' + (user(S.meta.peer).display || 'деканат #нанарах'));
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
    document.addEventListener('play', onMediaPlay, true);
    document.addEventListener('pause', onMediaPause, true);
    document.addEventListener('timeupdate', onMediaTime, true);
    document.addEventListener('loadedmetadata', onMediaMeta, true);
    document.addEventListener('durationchange', onMediaMeta, true);
    document.addEventListener('ended', onMediaEnded, true);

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
