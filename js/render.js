/* Discord archive clone — message rendering */
(() => {
  'use strict';
  const DC = window.DC;
  const { ICON, S, esc, timeTs, fullTs, shortTs, dayTs, dayKey, fmtDur, fmtSize, user, avatarInner, initial, md, mdInline, snippet } = DC;

  const FILE_COLORS = { jar: '#f0b232', exe: '#5865f2', apk: '#23a55a', zip: '#f0b232', txt: '#949ba4', js: '#f0b232', ogg: '#eb6f92', mp3: '#eb6f92', wav: '#eb6f92', tar: '#eb6f92', gz: '#eb6f92', zst: '#eb6f92', xz: '#eb6f92', zxt: '#eb6f92', db: '#5865f2', html: '#eb6f92', json: '#f0b232', png: '#5865f2', jpg: '#5865f2', jpeg: '#5865f2', webp: '#5865f2', gif: '#5865f2', mp4: '#eb6f92', webm: '#eb6f92', mov: '#eb6f92', bat: '#23a55a', cmd: '#23a55a', ps1: '#5865f2', sh: '#23a55a' };

  function galAdd(key, item) {
    let a = S.galleries.get(key);
    if (!a) { a = []; S.galleries.set(key, a); }
    a.push(item);
    return a.length - 1;
  }

  function extOf(name) {
    const n = String(name || '');
    const i = n.lastIndexOf('.');
    return i > 0 ? n.slice(i + 1).toLowerCase() : '';
  }

  function fileIcon(ext) {
    const label = esc((ext || 'file').toUpperCase().slice(0, 4));
    const col = FILE_COLORS[(ext || '').toLowerCase()] || '#949ba4';
    return '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 3h16l10 10v22a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" fill="#313338" stroke="' + col + '" stroke-width="2"/><path d="M24 3v10h10" fill="none" stroke="' + col + '" stroke-width="2"/><text x="20" y="29" text-anchor="middle" font-size="9.5" font-weight="700" fill="' + col + '" font-family="Arial, sans-serif">' + label + '</text></svg>';
  }

  function fileCardHtml(a, unavailable) {
    const url = (!unavailable && a.fid) ? S.files[a.fid] : null;
    const name = a.n || 'file';
    const nameHtml = url
      ? '<a class="file-name" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(name) + '</a>'
      : '<span class="file-name">' + esc(name) + '</span>';
    const dl = url
      ? '<a class="file-btn" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" title="Скачать файл" aria-label="Скачать ' + esc(name) + '">' + ICON.download + '</a>'
      : '';
    const sizeText = fmtSize(a.s || 0) + (unavailable ? ' · недоступно в архиве' : '') + (url ? ' · GitHub Releases' : '');
    return '<div class="file-card' + (unavailable ? ' unavailable' : '') + '">' +
      '<div class="file-ic">' + fileIcon(extOf(name)) + '</div>' +
      '<div class="file-meta">' + nameHtml + '<span class="file-size">' + esc(sizeText) + '</span></div>' +
      (dl ? '<div class="file-actions">' + dl + '</div>' : '') + '</div>';
  }

  function attachmentsHtml(atts, m) {
    const imgs = atts.filter(a => (a.k === 'image' || a.k === 'gif') && a.src);
    const rest = atts.filter(a => !((a.k === 'image' || a.k === 'gif') && a.src));
    let h = '';
    if (imgs.length) {
      const single = imgs.length === 1;
      h += '<div class="atts imgs' + (single ? '' : ' img-grid') + '">';
      imgs.forEach(a => {
        const gi = galAdd(m.id, { src: a.src, name: a.n || 'image', size: a.s || 0 });
        const dims = (single && a.w && a.h) ? ' width="' + a.w + '" height="' + a.h + '"' : '';
        h += '<img class="att-img" src="' + esc(a.src) + '" alt="' + esc(a.n || '') + '" loading="lazy" decoding="async" data-gal="' + esc(m.id) + '" data-gi="' + gi + '"' + dims + '>';
      });
      h += '</div>';
    }
    for (const a of rest) {
      if (!a.src && a.fid && S.files[a.fid]) {
        h += fileCardHtml(a, false);
      } else if (!a.src && (a.k === 'image' || a.k === 'video' || a.k === 'audio' || a.k === 'gif')) {
        h += fileCardHtml(a, true);
      } else if (a.k === 'video' && a.src) {
        h += '<video class="att-video" controls preload="metadata" playsinline src="' + esc(a.src) + '"' + (a.w && a.h ? ' width="' + a.w + '" height="' + a.h + '"' : '') + '></video>';
      } else if (a.k === 'audio' && a.src) {
        h += '<div class="att-audio-wrap"><audio class="att-audio" controls preload="none" src="' + esc(a.src) + '"></audio></div>';
      } else {
        h += fileCardHtml(a, !a.fid);
      }
      if (a.tx != null) {
        h += '<pre class="txt-preview">' + esc(a.tx) + '</pre>';
        if (a.txc) h += '<div class="txt-note">Показано начало файла — откройте или скачайте файл, чтобы увидеть его полностью.</div>';
      }
    }
    return h;
  }

  function embedHtml(e, m) {
    const col = (typeof e.col === 'number') ? '#' + (e.col & 0xFFFFFF).toString(16).padStart(6, '0') : '';
    const link = e.u && /^https?:\/\//i.test(e.u) ? e.u : '';
    let content = '';
    const isGifv = e.t === 'gifv' && e.vd && e.vd.src;
    if (e.pr && e.pr.n && !isGifv) {
      content += '<div class="emb-prov">' + (e.pr.u && /^https?:/i.test(e.pr.u) ? '<a href="' + esc(e.pr.u) + '" target="_blank" rel="noopener noreferrer" style="color:inherit">' + esc(e.pr.n) + '</a>' : esc(e.pr.n)) + '</div>';
    }
    if (e.au && e.au.n) {
      const auName = e.au.u && /^https?:/i.test(e.au.u)
        ? '<a href="' + esc(e.au.u) + '" target="_blank" rel="noopener noreferrer">' + esc(e.au.n) + '</a>'
        : esc(e.au.n);
      content += '<div class="emb-author">' + (e.au.i && /^https?:/i.test(e.au.i) ? '<img src="' + esc(e.au.i) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">' : '') + auName + '</div>';
    }
    if (e.ti) {
      content += '<div class="emb-title">' + (link ? '<a href="' + esc(link) + '" target="_blank" rel="noopener noreferrer">' + esc(e.ti) + '</a>' : esc(e.ti)) + '</div>';
    }
    if (e.d) content += '<div class="emb-desc md">' + md(e.d) + '</div>';
    if (e.f && e.f.length) {
      content += '<div class="emb-fields">' + e.f.map(f =>
        '<div class="emb-field' + (f.i ? ' inline' : '') + '">' +
        '<div class="emb-fname">' + mdInline(f.n || '') + '</div>' +
        '<div class="emb-fval md">' + md(f.v || '') + '</div></div>'
      ).join('') + '</div>';
    }
    let inner = '<div class="embed-content">' + content + '</div>';
    if (e.th && e.th.src && e.t !== 'video') {
      inner += '<img class="emb-thumb" src="' + esc(e.th.src) + '" alt="" loading="lazy">';
    }
    let body = '<div class="embed-inner">' + inner + '</div>';

    if (e.vd && e.vd.src) {
      body += '<video class="emb-gifv" autoplay loop muted playsinline preload="metadata" src="' + esc(e.vd.src) + '"' + (e.vd.w ? ' width="' + e.vd.w + '"' : '') + (e.vd.h ? ' height="' + e.vd.h + '"' : '') + '></video>';
    } else if (e.t === 'video' && (e.vd || (e.th && e.th.src))) {
      const href = link || (e.vd && e.vd.ru && /^https?:/i.test(e.vd.ru) ? e.vd.ru : '');
      const thumb = e.th && e.th.src ? '<img src="' + esc(e.th.src) + '" alt="" loading="lazy">' : '';
      const play = '<span class="emb-play">' + ICON.play + '</span>';
      if (href && thumb) body += '<a class="emb-video-link" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer" title="Открыть видео">' + thumb + play + '</a>';
      else if (thumb) body += '<div class="emb-video-link">' + thumb + play + '</div>';
      else if (href) body += '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">Открыть видео</a>';
      if (!thumb) body += '<div class="emb-unavail">Превью видео недоступно в архиве</div>';
    } else if (e.im && e.im.src) {
      const gi = galAdd(m.id, { src: e.im.src, name: (e.ti || 'image') + '', size: 0 });
      body += '<img class="emb-img" src="' + esc(e.im.src) + '" alt="' + esc(e.ti || '') + '" loading="lazy" data-gal="' + esc(m.id) + '" data-gi="' + gi + '"' + (e.im.w && e.im.h ? ' width="' + e.im.w + '" height="' + e.im.h + '"' : '') + '>';
    } else if (e.un) {
      body += '<div class="emb-unavail">Медиа из этого сообщения недоступно в архиве</div>';
    } else if ((e.im && e.im.ru) || (e.th && e.th.ru)) {
      const ru = (e.im && e.im.ru) || (e.th && e.th.ru);
      if (/^https?:/i.test(ru)) body += '<a href="' + esc(ru) + '" target="_blank" rel="noopener noreferrer">Открыть изображение</a>';
    }
    if ((e.ft && (e.ft.t || e.ft.i)) || e.ts) {
      body += '<div class="emb-footer">' +
        (e.ft && e.ft.i && /^https?:/i.test(e.ft.i) ? '<img src="' + esc(e.ft.i) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">' : '') +
        (e.ft && e.ft.t ? '<span>' + esc(e.ft.t) + '</span>' : '') +
        (e.ts ? '<span>' + (e.ft && e.ft.t ? '• ' : '') + esc(fullTs(e.ts)) + '</span>' : '') + '</div>';
    }
    return '<div class="embed"' + (col ? ' style="--ec:' + col + '"' : '') + '>' + body + '</div>';
  }

  function buttonsHtml(rows) {
    return rows.map(line => '<div class="btn-row">' + line.map(b => {
      if (b.text) return '<div class="msg-text md">' + md(b.label || '') + '</div>';
      const st = Number(b.style) || 2;
      const cls = st >= 1 && st <= 5 ? ' style-' + st : '';
      return '<button class="dc-btn' + cls + '" data-btn="' + esc(b.label || '') + '" title="Кнопка из архива Discord">' +
        (b.emoji ? '<span>' + esc(b.emoji) + '</span>' : '') +
        '<span>' + esc(b.label || '') + '</span>' +
        (st === 5 ? ICON.external : '') + '</button>';
    }).join('') + '</div>').join('');
  }

  function rxHtml(rxs) {
    return '<div class="rx-row">' + rxs.map(r => {
      const em = r.eid
        ? '<img class="rx-em" src="https://cdn.discordapp.com/emojis/' + esc(r.eid) + '.png" alt="" loading="lazy" onerror="this.style.display=\'none\'">'
        : esc(r.e || '');
      return '<button class="rx' + (r.me ? ' me' : '') + '" data-rx="' + esc(r.e || '') + '" data-rxn="' + r.n + '" title="' + (r.me ? 'Вы поставили реакцию' : 'Реакция') + '"><span class="rx-e">' + em + '</span><span class="rx-n">' + r.n + '</span></button>';
    }).join('') + '</div>';
  }

  function replyHtml(m) {
    const ref = m.ref;
    if (!ref || !ref.mid) return '';
    const t = S.byId.get(ref.mid);
    const u = t ? user(t.a) : null;
    const sn = t ? snippet(t) : 'Исходное сообщение недоступно';
    const av = u
      ? '<span data-uid="' + u.id + '">' + (u.avatar
        ? '<img class="reply-av" src="' + esc(u.avatar) + '" alt="" loading="lazy">'
        : '<span class="reply-av av-fallback" style="background:' + u.color + '">' + esc(initial(u)) + '</span>') + '</span>'
      : '';
    const name = u
      ? '<span class="reply-name" data-uid="' + u.id + '" style="color:' + u.color + '">@' + esc(u.display || u.username) + '</span>'
      : '<span class="reply-name">@неизвестно</span>';
    return '<div class="reply" data-jump="' + esc(ref.mid) + '" role="button" title="Перейти к сообщению">' + av + name + '<span class="reply-snip">' + esc(sn) + '</span></div>';
  }

  function snapshotHtml(ns, m) {
    let h = '<div class="fwd"><div class="fwd-head">' + ICON.forward + '<span>Переслано</span>' + (ns.ts ? '<span class="fwd-ts">· ' + esc(shortTs(ns.ts)) + '</span>' : '') + '</div><div class="fwd-body">';
    if (ns.c) h += '<div class="msg-text md">' + md(ns.c) + '</div>';
    if (ns.att && ns.att.length) h += attachmentsHtml(ns.att, m);
    if (ns.emb && ns.emb.length) ns.emb.forEach(e => { h += embedHtml(e, m); });
    if (ns.btn && ns.btn.length) h += buttonsHtml(ns.btn);
    h += '</div></div>';
    return h;
  }

  function callHtml(m) {
    const u = user(m.a);
    const c = m.call || {};
    const p = c.p || [];
    const me = m.a === S.meta.me;
    const nick = u.display || u.username;
    let dur = null;
    if (c.end) { const s = (new Date(c.end) - new Date(m.ts)) / 1000; if (s >= 0) dur = s; }
    const answered = p.length >= 2;
    let text, cls;
    if (dur === null) {
      cls = 'green';
      text = me ? 'Вы начали звонок' : 'Входящий звонок от <b>' + esc(nick) + '</b>';
    } else if (answered) {
      cls = 'green';
      text = me ? 'Вы совершили звонок, который длился ' + fmtDur(dur) : 'Входящий звонок от <b>' + esc(nick) + '</b>, который длился ' + fmtDur(dur);
    } else if (me) {
      if (dur >= 60) { cls = 'green'; text = 'Вы совершили звонок, который длился ' + fmtDur(dur); }
      else { cls = 'grey'; text = 'Вы отменили звонок'; }
    } else {
      cls = 'red';
      text = 'Пропущенный звонок от <b>' + esc(nick) + '</b>';
    }
    const title = 'Звонок · ' + fullTs(m.ts) + (c.end ? ' — ' + timeTs(c.end) : '') + (dur !== null ? ' · ' + fmtDur(dur) : '') + (p.length ? ' · участников: ' + p.length : '');
    return '<div class="call" data-mid="' + esc(m.id) + '" title="' + esc(title) + '">' +
      '<div class="call-ic ' + cls + '">' + (cls === 'red' ? ICON.phoneMissed : ICON.phone) + '</div>' +
      '<div class="call-main"><div class="call-text">' + text + '</div>' + (m.rx && m.rx.length ? rxHtml(m.rx) : '') + '</div></div>';
  }

  function sysHtml(m) {
    const u = user(m.a);
    const nick = u.display || u.username;
    const target = (m.ref && m.ref.mid) || '';
    const tgt = target ? S.byId.get(target) : null;
    const snip = tgt ? snippet(tgt) : '';
    return '<div class="sys" data-mid="' + esc(m.id) + '" data-jump="' + esc(target) + '" role="button" title="' + esc(snip || 'Закреплённое сообщение') + '">' +
      '<div class="sys-ic">' + ICON.pin + '</div>' +
      '<div class="sys-text"><b style="color:' + u.color + '">' + esc(nick) + '</b> закрепил(а) сообщение' + (tgt ? ' · <span class="sys-link">Показать</span>' : '') + '</div></div>';
  }

  function isCompactApp(m) {
    return m.t === 23 && !(m.c || (m.att && m.att.length) || (m.emb && m.emb.length) || (m.btn && m.btn.length) || (m.snap && m.snap.length));
  }

  function appCmdHtml(m) {
    const u = user(m.a);
    const appName = (m.int && m.int.app) || u.display || u.username;
    const nick = u.display || u.username;
    const cmd = (m.int && m.int.name) || '';
    const who = m.int && m.int.uid && m.int.uid !== u.id ? '<span class="call-meta">от <span class="mention" data-uid="' + m.int.uid + '" role="button">@' + esc(DC.nickOf(m.int.uid)) + '</span></span>' : '';
    return '<div class="appcmd" data-mid="' + esc(m.id) + '" title="' + esc((m.int && m.int.ad) || '') + '">' +
      '<div class="appcmd-av" data-uid="' + u.id + '" role="button">' + avatarInner(u) + '</div>' +
      '<div class="appcmd-main"><div class="appcmd-line">' +
      '<span class="msg-name" data-uid="' + u.id + '" style="color:' + u.color + '">' + esc(appName) + '</span>' +
      '<span class="msg-bot">Бот</span>' +
      '<span class="call-meta">использована команда <code>/' + esc(cmd) + '</code></span>' + who +
      '</div>' + (m.int && m.int.ad ? '<div class="appcmd-desc">' + esc(m.int.ad) + '</div>' : '') + '</div></div>';
  }

  function canGroup(prev, m) {
    if (!prev) return false;
    if (m.t === 19) return false;
    if (isCompactApp(m) || isCompactApp(prev)) return false;
    if (!(prev.t === 0 || prev.t === 19 || prev.t === 23)) return false;
    if (!(m.t === 0 || m.t === 19 || m.t === 23)) return false;
    if (prev.a !== m.a) return false;
    return Math.abs(new Date(m.ts) - new Date(prev.ts)) <= 7 * 60 * 1000;
  }

  function msgTools() {
    return '<div class="msg-tools">' +
      '<button class="msg-tool" data-tool="react" title="Добавить реакцию" aria-label="Добавить реакцию">' + ICON.smile + '</button>' +
      '<button class="msg-tool" data-tool="reply" title="Ответить" aria-label="Ответить">' + ICON.reply + '</button>' +
      '<button class="msg-tool" data-tool="more" title="Ещё" aria-label="Ещё">' + ICON.more + '</button></div>';
  }

  function msgHtml(m, prev) {
    const u = user(m.a);
    const grouped = canGroup(prev, m);
    const name = u.display || u.username;
    let inner = '';
    if (m.t === 19) inner += replyHtml(m);
    if (!grouped) {
      inner += '<div class="msg-head">' +
        '<span class="msg-name" data-uid="' + u.id + '" role="button" style="color:' + u.color + '">' + esc(name) + '</span>' +
        (u.bot ? '<span class="msg-bot">Бот</span>' : '') +
        '<span class="msg-time" title="' + esc(fullTs(m.ts)) + '">' + esc(timeTs(m.ts)) + '</span>' +
        '</div>';
    }
    if (m.t === 23 && m.int) {
      inner += '<div class="app-used">' + ICON.app + '<span>Использована команда <code>/' + esc(m.int.name || '') + '</code>' + (m.int.app ? ' · ' + esc(m.int.app) : '') + '</span></div>';
    }
    if (m.c) {
      inner += '<div class="msg-text md">' + md(m.c) + (m.et ? ' <span class="msg-edited" title="Изменено ' + esc(fullTs(m.et)) + '">(изменено)</span>' : '') + '</div>';
    }
    if (m.snap && m.snap.length) m.snap.forEach(ns => { inner += snapshotHtml(ns, m); });
    if (m.att && m.att.length) inner += attachmentsHtml(m.att, m);
    if (m.emb && m.emb.length) m.emb.forEach(e => { inner += embedHtml(e, m); });
    if (m.btn && m.btn.length) inner += buttonsHtml(m.btn);
    if (m.rx && m.rx.length) inner += rxHtml(m.rx);

    const left = grouped
      ? '<div class="msg-gutter">' + esc(timeTs(m.ts)) + '</div>'
      : '<div class="msg-avatar" data-uid="' + u.id + '" role="button" title="' + esc(name) + '">' + avatarInner(u) + '</div>';
    return '<div class="msg' + (grouped ? ' grouped' : '') + '" data-mid="' + esc(m.id) + '">' +
      left + '<div class="msg-main">' + inner + msgTools() + '</div></div>';
  }

  function welcomeHtml(peer) {
    const name = peer.display || peer.username;
    return '<div class="welcome">' +
      '<div class="welcome-av" data-uid="' + peer.id + '" role="button" title="' + esc(name) + '">' + avatarInner(peer) + '</div>' +
      '<h1>' + esc(name) + '</h1>' +
      '<p>Начало вашей переписки с @' + esc(name) + '.</p>' +
      '<p class="welcome-hint">Архив Discord · ' + S.msgs.length.toLocaleString('ru-RU') + ' сообщений · нажмите на изображение, чтобы открыть его, и на имя автора — чтобы посмотреть профиль</p>' +
      '</div>';
  }

  function renderRow(m, prev) {
    if (m.t === 3) return callHtml(m);
    if (m.t === 6) return sysHtml(m);
    if (isCompactApp(m)) return appCmdHtml(m);
    return msgHtml(m, prev);
  }

  function renderAll() {
    const box = document.getElementById('messages');
    const html = [welcomeHtml(user(S.meta.peer))];
    let lastDay = '', prev = null;
    for (const m of S.msgs) {
      const dk = dayKey(m.ts);
      if (dk !== lastDay) {
        html.push('<div class="date-div"><span>' + esc(dayTs(m.ts)) + '</span></div>');
        lastDay = dk;
        prev = null;
      }
      html.push(renderRow(m, prev));
      if (isCompactApp(m) || m.t === 3 || m.t === 6) prev = null;
      else prev = m;
    }
    box.innerHTML = html.join('');
  }

  Object.assign(DC, { galAdd, extOf, fileIcon, fileCardHtml, attachmentsHtml, embedHtml, buttonsHtml, rxHtml, replyHtml, snapshotHtml, callHtml, sysHtml, appCmdHtml, isCompactApp, canGroup, msgHtml, welcomeHtml, renderRow, renderAll });
})();
