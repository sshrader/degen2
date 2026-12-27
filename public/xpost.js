// /admin/xpost: ready-made posts for X. Each opens X's compose window with the text filled in.
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var token = '', data = null;
  function api(path, body) {
    return fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Admin-Token': token }, body: JSON.stringify(body || {}) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, status: r.status, json: j }; }); });
  }
  // X counts a link as 23 characters, and emoji and most CJK as 2.
  function xlen(text, link) {
    var n = 0; Array.from(text).forEach(function (ch) { var c = ch.codePointAt(0); n += c > 0x10FF && !(c >= 0x2000 && c <= 0x206F) ? 2 : 1; });
    return n + (link ? 24 : 0);
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function mark(id, posted) { return api('/api/admin/xposted', { id: id, posted: posted }).then(function (r) { if (r.ok) data.posted = r.json.posted; }); }
  function draw() {
    var list = $('list'); list.textContent = '';
    var hide = $('hideposted').checked, shown = 0, done = 0;
    data.posts.forEach(function (p) {
      var posted = !!data.posted[p.id]; if (posted) done++;
      if (posted && hide) return; shown++;
      var card = el('section', 'panel xcard' + (posted ? ' done' : ''));
      var head = el('div', 'xhead'); head.appendChild(el('h2', null, p.title)); head.appendChild(el('span', 'xkind', p.kind));
      if (posted) head.appendChild(el('span', 'xdone', 'posted ' + new Date(data.posted[p.id]).toLocaleString()));
      card.appendChild(head);
      var ta = el('textarea', 'xtext'); ta.value = p.text; ta.rows = Math.min(10, p.text.split('\n').length + 1); ta.setAttribute('aria-label', p.title); card.appendChild(ta);
      var row = el('div', 'row');
      var lk = el('label', 'inline'), cb = el('input'); cb.type = 'checkbox'; cb.checked = $('linkall').checked || p.link; lk.appendChild(cb); lk.appendChild(document.createTextNode(' add link (' + data.url.replace(/^https?:\/\//, '') + ')')); row.appendChild(lk);
      var cnt = el('span', 'xcount'); row.appendChild(cnt);
      function count() { var n = xlen(ta.value, cb.checked); cnt.textContent = n + ' / 280'; cnt.classList.toggle('over', n > 280); go.disabled = n > 280 || !ta.value.trim(); }
      var copy = el('button', 'ghost', 'Copy'); copy.type = 'button';
      copy.onclick = function () { var t = ta.value + (cb.checked ? '\n\n' + data.url : ''); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { copy.textContent = 'Copied'; setTimeout(function () { copy.textContent = 'Copy'; }, 1500); }, function () { ta.select(); }); };
      var go = el('button', null, 'Post on X'); go.type = 'button';
      go.onclick = function () {
        var u = 'https://x.com/intent/tweet?text=' + encodeURIComponent(ta.value) + (cb.checked ? '&url=' + encodeURIComponent(data.url) : '');
        window.open(u, '_blank', 'noopener');
        mark(p.id, true).then(function () { setTimeout(draw, 400); });
      };
      var tog = el('button', 'ghost sm', posted ? 'Mark not posted' : 'Mark posted'); tog.type = 'button';
      tog.onclick = function () { mark(p.id, !posted).then(draw); };
      ta.oninput = count; cb.onchange = count;
      row.appendChild(copy); row.appendChild(go); row.appendChild(tog);
      card.appendChild(row); list.appendChild(card); count();
    });
    $('count').textContent = data.posts.length + ' drafts, ' + done + ' posted' + (hide && done ? ' (hidden)' : '') + '.';
    if (!shown) list.appendChild(el('p', 'd', 'Nothing left to post. Refresh after the station does something new.'));
  }
  function load() {
    $('tmsg').textContent = 'Loading…';
    return api('/api/admin/xposts').then(function (r) {
      if (r.status === 401) { $('tools').hidden = true; $('signin').hidden = false; $('list').textContent = ''; $('msg').textContent = 'Wrong token.'; return; }
      if (!r.ok) { $('tmsg').textContent = r.json.error || 'Failed.'; return; }
      data = r.json; $('signin').hidden = true; $('tools').hidden = false; $('tmsg').textContent = ''; draw();
    });
  }
  $('tokform').addEventListener('submit', function (e) { e.preventDefault(); token = $('tok').value.trim(); if (token) load(); });
  $('refresh').addEventListener('click', load);
  $('hideposted').addEventListener('change', function () { if (data) draw(); });
  $('linkall').addEventListener('change', function () { if (data) draw(); });
})();
