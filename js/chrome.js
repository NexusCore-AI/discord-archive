/* Discord archive clone — sidebar, rail and header chrome */
(() => {
  'use strict';
  const DC = window.DC;
  const { ICON, S, esc, user, avatarInner, clanTag, initial, $ } = DC;

  function renderHeader() {
    const peer = user(S.meta.peer);
    const name = peer.display || peer.username;
    document.title = 'Discord — ' + name;
    const title = $('#ch-title');
    title.textContent = name;
    title.setAttribute('data-uid', peer.id);
    title.setAttribute('role', 'button');
    title.title = 'Открыть профиль ' + name;
    $('#ch-name').title = name;
    const chAv = $('#ch-avatar');
    chAv.innerHTML = avatarInner(peer) + '<span class="status-dot"></span>';
    chAv.setAttribute('data-uid', peer.id);
    chAv.setAttribute('role', 'button');
    chAv.title = name;
    const ci = $('#composer-input');
    ci.placeholder = 'Написать @' + name;
    $('#rail-dms').innerHTML = '<button class="rail-dm active" data-dm="' + esc(peer.id) + '" title="' + esc(name) + '">' +
      (peer.avatar ? '<img src="' + esc(peer.avatar) + '" alt="" loading="lazy">' : esc(initial(peer))) + '</button>';
    const home = $('#rail-home');
    home.setAttribute('data-toast', 'Личные сообщения · архив переписки');
  }

  function renderSidebar() {
    const me = user(S.meta.me);
    const peerId = String(S.meta.peer);
    // В архиве сохранена только переписка с одним собеседником — в списке ЛС показываем только его.
    const ids = [peerId];
    $('#dm-list').innerHTML = ids.map(id => {
      const u = user(id);
      const active = id === peerId;
      const nm = u.display || u.username;
      return '<button class="dm-item' + (active ? ' active' : '') + '" data-dm="' + esc(id) + '" title="' + esc(nm) + '">' +
        '<span class="dm-av">' + avatarInner(u) + '<span class="status-dot"></span></span>' +
        '<span class="dm-name">' + esc(nm) + '</span>' +
        (u.bot ? '<span class="dm-bot">Бот</span>' : '') + '</button>';
    }).join('');
    const meName = me.display || me.username;
    $('#sb-user').innerHTML =
      '<div class="sb-user-av" data-uid="' + esc(me.id) + '" role="button" title="' + esc(meName) + '">' + avatarInner(me) + '<span class="status-dot"></span></div>' +
      '<div class="sb-user-info" data-uid="' + esc(me.id) + '" role="button" title="Открыть профиль"><div class="sb-user-name"><span class="sb-user-nick">' + esc(meName) + '</span>' + clanTag(me) + '</div><div class="sb-user-status">В сети</div></div>' +
      '<div class="sb-user-btns">' +
      '<button class="sb-user-btn" data-toast="Микрофон недоступен в архиве" title="Микрофон" aria-label="Микрофон">' + ICON.mic + '</button>' +
      '<button class="sb-user-btn" data-toast="Наушники недоступны в архиве" title="Наушники" aria-label="Наушники">' + ICON.headphones + '</button>' +
      '<button class="sb-user-btn" data-toast="Настройки недоступны в архиве" title="Настройки пользователя" aria-label="Настройки">' + ICON.settings + '</button>' +
      '</div>';
  }

  Object.assign(DC, { renderHeader, renderSidebar });
})();
