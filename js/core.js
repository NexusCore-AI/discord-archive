/* Discord archive clone — core: state, utils, markdown */
(() => {
  'use strict';

  const ICON = {
    phone: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.61 21 3 13.39 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.46.57 3.58a1 1 0 0 1-.25 1.01l-2.2 2.2Z"/></svg>',
    phoneMissed: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.61 21 3 13.39 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.46.57 3.58a1 1 0 0 1-.25 1.01l-2.2 2.2Z"/><path fill="currentColor" d="M15 4h6v2h-6z"/></svg>',
    pin: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="m16 12 4-4-1-1-4 4-4-4V5l-1-1-5 5 1 1h2l4 4-4 4 1 1 4-4 4 4v2l1 1 5-5-1-1h-2l-4-4Z"/></svg>',
    forward: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M14 9V5l7 7-7 7v-4.1c-5 0-8.5 1.6-11 5.1 1-5 4-10 11-11Z"/></svg>',
    download: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M5 20h14v-2H5v2ZM19 9h-4V3H9v6H5l7 7 7-7Z"/></svg>',
    play: '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path fill="currentColor" d="M8 5v14l11-7z"/></svg>',
    external: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M19 19H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7h-2v7ZM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7Z"/></svg>',
    app: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M9.4 16.6 4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4Zm5.2 0 4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4Z"/></svg>',
    smile: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16ZM8.5 11A1.5 1.5 0 1 0 8.5 8a1.5 1.5 0 0 0 0 3Zm7 0A1.5 1.5 0 1 0 15.5 8a1.5 1.5 0 0 0 0 3Zm-9.4 2.5a5.5 5.5 0 0 0 11.8 0H6.1Z"/></svg>',
    reply: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11Z"/></svg>',
    more: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M6 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z"/></svg>',
    mic: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a1 1 0 1 0-2 0 3 3 0 0 1-6 0 1 1 0 1 0-2 0 5 5 0 0 0 4 4.9V19H8v2h8v-2h-3v-3.1A5 5 0 0 0 17 11Z"/></svg>',
    headphones: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 3a9 9 0 0 0-9 9v7a2 2 0 0 0 2 2h3v-8H5v-1a7 7 0 0 1 14 0v1h-3v8h3a2 2 0 0 0 2-2v-7a9 9 0 0 0-9-9Z"/></svg>',
    settings: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M19.14 12.94a7.07 7.07 0 0 0 .05-.94 7.07 7.07 0 0 0-.05-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.61-.22l-2.39.96a7.3 7.3 0 0 0-1.62-.94l-.36-2.54a.5.5 0 0 0-.5-.42h-3.84a.5.5 0 0 0-.5.42l-.36 2.54c-.58.24-1.12.55-1.62.94l-2.39-.96a.5.5 0 0 0-.61.22L2.74 8.84a.5.5 0 0 0 .12.64l2.03 1.58a7.07 7.07 0 0 0 0 1.88l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32c.13.23.4.32.61.22l2.39-.96c.5.39 1.04.7 1.62.94l.36 2.54c.04.24.25.42.5.42h3.84c.25 0 .46-.18.5-.42l.36-2.54c.58-.24 1.12-.55 1.62-.94l2.39.96c.22.1.48 0 .61-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58ZM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7Z"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M16.59 8.59 12 13.17 7.41 8.59 6 10l6 6 6-6-1.41-1.41Z"/></svg>',
    expand: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M21 3h-7v2h3.59L11 11.59 12.41 13 19 6.41V10h2V3ZM3 21h7v-2H6.41L13 12.41 11.59 11 5 17.59V14H3v7Z"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M18.3 5.71 12 12l6.3 6.29-1.42 1.42L10.59 13.4 4.3 19.71 2.88 18.3 9.17 12 2.88 5.71 4.3 4.29l6.29 6.3 6.29-6.3 1.42 1.42Z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M6 19h4V5H6v14Zm8-14v14h4V5h-4Z"/></svg>',
    playSm: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M8 5v14l11-7z"/></svg>',
    music: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6v2Z"/></svg>'
  };

  const S = { data: null, users: {}, msgs: [], byId: new Map(), files: {}, meta: {}, galleries: new Map(), search: [], txtMap: new Map() };

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const escReg = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const $ = (sel, root = document) => root.querySelector(sel);

  const fTime = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const fFull = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const fDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  const fShortDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
  const fDay = new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const validDate = ts => { const d = new Date(ts); return isNaN(d.getTime()) ? new Date(0) : d; };
  const pad2 = n => String(n).padStart(2, '0');
  const timeTs = ts => fTime.format(validDate(ts));
  const hdrTs = ts => { const d = validDate(ts); return pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1) + '.' + d.getFullYear() + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); };
  const fullTs = ts => fFull.format(validDate(ts));
  const dateTs = ts => fDate.format(validDate(ts));
  const dayTs = ts => fDay.format(validDate(ts));
  const shortTs = ts => fShortDate.format(validDate(ts)) + ', ' + fTime.format(validDate(ts));
  const dayKey = ts => { const d = validDate(ts); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); };

  function plural(n, one, few, many) {
    n = Math.abs(n) % 100; const n1 = n % 10;
    if (n > 10 && n < 20) return many;
    if (n1 > 1 && n1 < 5) return few;
    if (n1 === 1) return one;
    return many;
  }

  function fmtDur(sec) {
    sec = Math.max(0, Math.round(sec));
    if (sec < 60) return sec + ' ' + plural(sec, 'секунда', 'секунды', 'секунд');
    const totalMin = Math.floor(sec / 60);
    if (totalMin < 60) return totalMin + ' ' + plural(totalMin, 'минута', 'минуты', 'минут');
    const totalH = Math.floor(totalMin / 60);
    if (totalH < 24) {
      const m = totalMin % 60;
      return totalH + ' ' + plural(totalH, 'час', 'часа', 'часов') + (m ? ' ' + m + ' ' + plural(m, 'минута', 'минуты', 'минут') : '');
    }
    const d = Math.floor(totalH / 24), h = totalH % 24;
    return d + ' ' + plural(d, 'день', 'дня', 'дней') + (h ? ' ' + h + ' ' + plural(h, 'час', 'часа', 'часов') : '');
  }

  function fmtSize(b) {
    b = Number(b) || 0;
    if (b < 1024) return b + ' Б';
    const kb = b / 1024;
    if (kb < 1024) return (kb < 10 ? kb.toFixed(1) : Math.round(kb)) + ' КБ';
    const mb = kb / 1024;
    if (mb < 1024) return (mb < 10 ? mb.toFixed(1) : Math.round(mb)) + ' МБ';
    const gb = mb / 1024;
    return (gb < 10 ? gb.toFixed(2) : gb.toFixed(1)) + ' ГБ';
  }

  const UNKNOWN = { username: 'unknown', display: 'Неизвестный пользователь', bot: false, avatar: null, color: '#949ba4' };
  function user(id) {
    const u = S.users[id];
    return u ? Object.assign({}, UNKNOWN, u) : Object.assign({ id }, UNKNOWN);
  }
  function nickOf(id) { const u = user(id); return u.display || u.username || 'unknown'; }
  function initial(u) { return ((u.display || u.username || '?').trim()[0] || '?').toUpperCase(); }
  function avatarInner(u) {
    const inner = u.avatar
      ? '<img src="' + esc(u.avatar) + '" alt="" loading="lazy">'
      : '<span class="av-fallback" style="background:' + esc(u.color || '#5865f2') + '">' + esc(initial(u)) + '</span>';
    return '<span class="av-wrap"><span class="av-clip">' + inner + '</span>' +
      (u.deco ? '<img class="av-deco" src="' + esc(u.deco) + '" alt="" aria-hidden="true" loading="lazy">' : '') + '</span>';
  }
  function clanTag(u) {
    if (!u || !u.tag) return '';
    return '<span class="clan-tag" title="Тег гильдии">' +
      (u.tag_icon ? '<img class="clan-badge" src="' + esc(u.tag_icon) + '" alt="" loading="lazy">' : '') +
      esc(u.tag) + '</span>';
  }

  // ---------- markdown ----------
  function splitTrail(url) {
    let core = url, tail = '';
    for (;;) {
      const c0 = core, t0 = tail;
      while (core && '.,;:!?'.includes(core[core.length - 1])) { tail = core.slice(-1) + tail; core = core.slice(0, -1); }
      const count = (s, ch) => s.split(ch).length - 1;
      if (core.endsWith(')') && count(core, ')') > count(core, '(')) { tail = ')' + tail; core = core.slice(0, -1); }
      if (core.endsWith(']') && count(core, ']') > count(core, '[')) { tail = ']' + tail; core = core.slice(0, -1); }
      if (core === c0 && tail === t0) break;
    }
    return [core, tail];
  }

  function fmtEsc(s) {
    s = s.replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/__(?=\S)([\s\S]*?\S)__/g, '<u>$1</u>');
    s = s.replace(/~~(?=\S)([\s\S]*?\S)~~/g, '<s>$1</s>');
    s = s.replace(/\|\|(?=\S)([\s\S]*?\S)\|\|/g, '<span class="spoiler" role="button" tabindex="0">$1</span>');
    s = s.replace(/(^|[^\w*])\*(?=[^\s*.])([^*\n]*?[^\s*])\*(?![\w*])/g, '$1<em>$2</em>');
    s = s.replace(/(^|[^\w_])_(?=[^\s_])([^_\n]*?[^\s_])_(?![\w_])/g, '$1<em>$2</em>');
    return s;
  }

  function mdInline(raw) {
    const st = [];
    const keep = h => { st.push(h); return '\u0000' + (st.length - 1) + '\u0000'; };
    let s = String(raw ?? '').replace(/\r\n?/g, '\n');
    s = s.replace(/`([^`\n]+)`/g, (m, c) => keep('<code class="md-code">' + esc(c) + '</code>'));
    s = s.replace(/<(a?):([A-Za-z0-9_~]+):(\d+)>/g, (m, an, name, id) =>
      keep('<img class="emoji" src="https://cdn.discordapp.com/emojis/' + id + '.' + (an ? 'gif' : 'png') + '" alt=":' + name + ':" title=":' + name + ':" loading="lazy" onerror="this.replaceWith(\':' + name + ':\')">'));
    s = s.replace(/<@!?(\d+)>/g, (m, id) => keep('<span class="mention" data-uid="' + id + '" role="button">@' + esc(nickOf(id)) + '</span>'));
    s = s.replace(/<@&(\d+)>/g, () => keep('<span class="mention" role="button">@role</span>'));
    s = s.replace(/<#(\d+)>/g, () => keep('<span class="mention" role="button">#channel</span>'));
    s = s.replace(/<t:(\d+)(?::([tTdDfFR]))?>/g, (m, unix, style) => {
      const d = new Date(Number(unix) * 1000);
      let out;
      if (style === 't' || style === 'T') out = fTime.format(d);
      else if (style === 'd') out = fShortDate.format(d);
      else if (style === 'D') out = fDate.format(d);
      else if (style === 'R') out = 'давно';
      else out = fullTs(d.getTime());
      return keep('<span title="' + esc(fullTs(d.getTime())) + '">' + esc(out) + '</span>');
    });
    s = s.replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, (m, text, url) => keep('<a class="md-link" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + fmtEsc(esc(text)) + '</a>'));
    s = s.replace(/https?:\/\/[^\s<>"']+/g, m => {
      const [core, tail] = splitTrail(m);
      if (!core) return m;
      return keep('<a class="md-link" href="' + esc(core) + '" target="_blank" rel="noopener noreferrer">' + esc(core) + '</a>') + tail;
    });
    s = esc(s);
    s = fmtEsc(s);
    s = s.replace(/\n/g, '<br>');
    for (let pass = 0; pass < 4; pass++) {
      if (s.indexOf('\u0000') === -1) break;
      s = s.replace(/\u0000(\d+)\u0000/g, (m, i) => (st[Number(i)] !== undefined ? st[Number(i)] : m));
    }
    return s;
  }

  function mdBlocks(raw) {
    const lines = raw.split('\n');
    let out = '', i = 0;
    while (i < lines.length) {
      const line = lines[i];
      if (line === '') { out += '<br>'; i++; continue; }
      if (line.startsWith('>>> ')) {
        const rest = [line.slice(4)].concat(lines.slice(i + 1)).join('\n');
        out += '<blockquote>' + rest.split('\n').map(l => mdInline(l)).join('<br>') + '</blockquote>';
        break;
      }
      if (/^>(\s|$)/.test(line)) {
        const buf = [];
        while (i < lines.length && /^>(\s|$)/.test(lines[i])) { buf.push(lines[i].replace(/^> ?/, '')); i++; }
        out += '<blockquote>' + buf.map(l => mdInline(l)).join('<br>') + '</blockquote>';
        continue;
      }
      const hm = line.match(/^(#{1,3})\s+(.+)$/);
      if (hm) { out += '<div class="md-h md-h' + hm[1].length + '">' + mdInline(hm[2]) + '</div>'; i++; continue; }
      if (/^\s*[-*]\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*[-*]\s+/, '')); i++; }
        out += '<ul class="md-ul">' + items.map(t => '<li>' + mdInline(t) + '</li>').join('') + '</ul>';
        continue;
      }
      if (/^\s*\d+\.\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*\d+\.\s+/, '')); i++; }
        out += '<ol class="md-ol">' + items.map(t => '<li>' + mdInline(t) + '</li>').join('') + '</ol>';
        continue;
      }
      out += mdInline(line) + '<br>';
      i++;
    }
    return out;
  }

  function md(raw) {
    let s = String(raw ?? '').replace(/\r\n?/g, '\n');
    if (!s) return '';
    if (s.indexOf('```') === -1) return mdBlocks(s).replace(/(?:<br>)+$/, '');
    const parts = s.split('```');
    let out = '';
    parts.forEach((p, i) => {
      if (i % 2 === 1) {
        let body = p;
        const m = p.match(/^([A-Za-z0-9_+#.-]*)[ \t]*\n/);
        if (m) body = p.slice(m[0].length);
        body = body.replace(/\n$/, '');
        out += '<pre class="md-pre"><code>' + esc(body) + '</code></pre>';
      } else {
        out += mdBlocks(p).replace(/(?:<br>)+$/, '');
      }
    });
    return out;
  }

  function mdPlain(s) {
    return String(s ?? '')
      .replace(/```[\s\S]*?```/g, ' [код] ')
      .replace(/`([^`]*)`/g, '$1')
      .replace(/<@!?\d+>/g, '@...')
      .replace(/[*_~|>#]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function snippet(m) {
    if (!m) return '';
    let t = mdPlain(m.c || '');
    if (!t && m.att && m.att.length) t = '📎 ' + m.att.map(a => a.n).join(', ');
    if (!t && m.emb && m.emb.length) { const e = m.emb[0]; t = e.ti || mdPlain(e.d) || e.u || 'Ссылка'; }
    if (!t && m.snap && m.snap.length) { const s = m.snap[0]; t = 'Пересланное сообщение' + (s.c ? ': ' + mdPlain(s.c) : ''); }
    if (!t && m.t === 3) t = 'Звонок';
    if (!t && m.t === 6) t = 'Закреплённое сообщение';
    if (!t) t = 'Сообщение';
    return t.length > 110 ? t.slice(0, 110) + '…' : t;
  }

  function searchSnippet(m) {
    if (m.c) return m.c;
    if (m.snap && m.snap.length) {
      const s = m.snap[0];
      if (s.c) return s.c;
      if (s.att && s.att.length) return s.att.map(a => '📎 ' + a.n).join(', ');
      if (s.emb && s.emb.length) return s.emb[0].ti || s.emb[0].d || s.emb[0].u || '';
      return 'Пересланное сообщение';
    }
    if (m.att && m.att.length) return m.att.map(a => '📎 ' + a.n).join(', ');
    if (m.emb && m.emb.length) return m.emb[0].ti || m.emb[0].d || m.emb[0].u || 'Ссылка';
    if (m.t === 3) return 'Звонок';
    if (m.t === 6) return 'Закреплённое сообщение';
    return '';
  }

  function highlight(text, terms) {
    let s = String(text || '').replace(/\s+/g, ' ').trim();
    const max = 240;
    if (s.length > max) {
      const low = s.toLowerCase();
      const first = terms.map(t => low.indexOf(t)).filter(i => i >= 0).sort((a, b) => a - b)[0];
      const start = first !== undefined ? Math.max(0, first - 60) : 0;
      s = (start > 0 ? '…' : '') + s.slice(start, start + max) + (start + max < s.length ? '…' : '');
    }
    let h = esc(s);
    const uniq = Array.from(new Set(terms.filter(t => t && t.length >= 1))).sort((a, b) => b.length - a.length);
    for (const t of uniq) {
      try {
        const re = new RegExp(escReg(esc(t)), 'gi');
        h = h.replace(re, m => '<mark>' + m + '</mark>');
      } catch (e) { /* ignore */ }
    }
    return h;
  }

  window.DC = { ICON, S, esc, escReg, $, timeTs, hdrTs, fullTs, dateTs, dayTs, shortTs, dayKey, validDate, plural, fmtDur, fmtSize, user, nickOf, initial, avatarInner, clanTag, splitTrail, md, mdPlain, mdInline, snippet, searchSnippet, highlight };
})();
