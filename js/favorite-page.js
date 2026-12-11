/* Страница «Избранное»: список из localStorage, удаление и изменение порядка
   перетаскиванием карточек (HTML5 Drag & Drop) или кнопками ↑ ↓. */
(function () {
    'use strict';

    var list = document.getElementById('fav-list');
    var Store = window.LolitaFavorites;
    var DATA = window.LOLITA_PRODUCTS || [];
    if (!list || !Store) { return; }

    var empty = document.getElementById('fav-empty');
    var hint = document.getElementById('fav-hint');
    var live = document.getElementById('fav-live');
    var dragged = null;

    var byId = {};
    DATA.forEach(function (p) { byId[String(p.id)] = p; });

    function money(v) { return new Intl.NumberFormat('ru-RU').format(v) + '\u00a0₽'; }
    function esc(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function say(t) { if (live) { live.textContent = ''; live.textContent = t; } }

    function card(p) {
        var price = p.sale > 0 ? money(p.final) + ' <del class="fav-old">' + money(p.cost) + '</del>' : money(p.cost);
        return '<div class="card" draggable="true" data-id="' + p.id + '">' +
            '<div class="card-left"><a href="' + esc(p.url) + '"><img src="' + esc(p.img) + '" alt="' + esc(p.title) + '" draggable="false"></a></div>' +
            '<div class="card-right"><h3><a href="' + esc(p.url) + '" draggable="false">' + esc(p.title) + '</a></h3>' +
            '<p class="description">' + esc(p.desc) + '</p><p class="price">' + price + '</p></div>' +
            '<div class="fav-tools">' +
            '<button type="button" class="fav-move" data-move="-1" aria-label="Переместить выше: ' + esc(p.title) + '" title="Выше">↑</button>' +
            '<button type="button" class="fav-move" data-move="1" aria-label="Переместить ниже: ' + esc(p.title) + '" title="Ниже">↓</button>' +
            '</div>' +
            '<div class="delete-btn"><a href="#" data-remove="' + p.id + '" role="button" aria-label="Удалить из избранного: ' + esc(p.title) + '" title="Удалить"><img src="assets/icons/trash.png" alt=""></a></div>' +
            '</div>';
    }

    function render() {
        var ids = Store.get().filter(function (id) { return byId[id]; });
        list.innerHTML = ids.map(function (id) { return card(byId[id]); }).join('');
        var has = ids.length > 0;
        if (empty) { empty.hidden = has; }
        if (hint) { hint.hidden = !has; hint.textContent = ids.length > 1 ? 'Перетащите карточки мышью или используйте кнопки ↑ ↓, чтобы изменить порядок.' : ''; }
    }

    function saveOrder() {
        var ids = [].map.call(list.querySelectorAll('.card'), function (c) { return c.getAttribute('data-id'); });
        Store.set(ids);
    }

    /* удаление и кнопки ↑ ↓ */
    list.addEventListener('click', function (e) {
        var rm = e.target.closest('[data-remove]');
        if (rm) {
            e.preventDefault();
            var id = rm.getAttribute('data-remove');
            var p = byId[id];
            Store.remove(id);
            if (p) { say(p.title + ' — убрано из избранного'); }
            return;
        }
        var mv = e.target.closest('[data-move]');
        if (mv) {
            var c = mv.closest('.card'), dir = parseInt(mv.getAttribute('data-move'), 10);
            var sib = dir < 0 ? c.previousElementSibling : c.nextElementSibling;
            if (!sib) { return; }
            if (dir < 0) { list.insertBefore(c, sib); } else { list.insertBefore(sib, c); }
            saveOrder();
            var again = c.querySelector('[data-move="' + dir + '"]'); if (again) { again.focus(); }
            say('Порядок изменён');
        }
    });

    /* перетаскивание для изменения порядка */
    function after(y) {
        var els = [].filter.call(list.querySelectorAll('.card'), function (c) { return c !== dragged; });
        var best = { offset: -Infinity, el: null };
        els.forEach(function (c) {
            var r = c.getBoundingClientRect(), off = y - r.top - r.height / 2;
            if (off < 0 && off > best.offset) { best = { offset: off, el: c }; }
        });
        return best.el;
    }
    list.addEventListener('dragstart', function (e) {
        var c = e.target.closest ? e.target.closest('.card') : null;
        if (!c) { return; }
        dragged = c;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', 'lolita-fav:' + c.getAttribute('data-id'));
        setTimeout(function () { c.classList.add('dragging'); }, 0);
        list.classList.add('is-sorting');
    });
    list.addEventListener('dragover', function (e) {
        if (!dragged) { return; }
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        var next = after(e.clientY);
        if (next == null) { list.appendChild(dragged); } else if (next !== dragged.nextElementSibling) { list.insertBefore(dragged, next); }
    });
    list.addEventListener('drop', function (e) { if (dragged) { e.preventDefault(); } });
    list.addEventListener('dragend', function () {
        if (!dragged) { return; }
        dragged.classList.remove('dragging');
        list.classList.remove('is-sorting');
        dragged = null;
        saveOrder();
    });

    window.addEventListener('lolita:favorites', function () { if (!dragged) { render(); } });
    window.addEventListener('storage', function () { if (!dragged) { render(); } });
    render();
})();
