/* Избранное: хранение в localStorage и добавление товаров.
   - В каталоге карточку товара можно ПЕРЕТАЩИТЬ мышью на кнопку «Избранное»
     (HTML5 Drag & Drop) или нажать на сердечко на карточке (для телефонов и клавиатуры).
   - На странице товара работают кнопки «В избранное».
   - Список избранного показывается на странице favorite.html (js/favorite-page.js). */
(function () {
    'use strict';

    var KEY = 'lolita_favorites';
    var script = document.currentScript;
    var root = script ? script.src.replace(/js\/favorites\.js(\?.*)?$/, '') : '';

    /* ---------- хранилище ---------- */
    function read() {
        try {
            var a = JSON.parse(localStorage.getItem(KEY) || '[]');
            return Array.isArray(a) ? a.map(String) : [];
        } catch (e) { return []; }
    }
    function write(list) {
        try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* localStorage недоступен */ }
        window.dispatchEvent(new CustomEvent('lolita:favorites'));
    }
    var Store = window.LolitaFavorites = {
        get: read,
        has: function (id) { return read().indexOf(String(id)) > -1; },
        add: function (id) { var l = read(); id = String(id); if (l.indexOf(id) < 0) { l.push(id); write(l); return true; } return false; },
        remove: function (id) { write(read().filter(function (x) { return x !== String(id); })); },
        toggle: function (id) { if (Store.has(id)) { Store.remove(id); return false; } Store.add(id); return true; },
        set: function (list) { write(list.map(String)); }
    };

    /* ---------- уведомление ---------- */
    var toastEl = null, toastTimer = null;
    function toast(text, action) {
        if (!toastEl) {
            toastEl = document.createElement('div');
            toastEl.className = 'lolita-toast';
            toastEl.setAttribute('role', 'status');
            toastEl.setAttribute('aria-live', 'polite');
            document.body.appendChild(toastEl);
        }
        toastEl.textContent = text;
        if (action && action.href) {
            var a = document.createElement('a');
            a.href = action.href;
            a.textContent = action.label || 'Открыть';
            toastEl.appendChild(document.createTextNode(' '));
            toastEl.appendChild(a);
        }
        toastEl.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, action ? 4500 : 2600);
    }
    window.LolitaToast = toast;
    function addedText(title, nowFav) { return title + (nowFav ? ' — добавлено в избранное' : ' — убрано из избранного'); }

    /* ---------- каталог: карточки, сердечки, перетаскивание ---------- */
    function idOfCard(card) {
        var a = card.querySelector('.pic-link, .name');
        var m = a && /itemCard-(\d+)/.exec(a.getAttribute('href') || '');
        return m ? m[1] : null;
    }
    function titleOfCard(card) {
        var n = card.querySelector('.name');
        return n ? n.textContent.trim() : 'Товар';
    }
    function prepareCards(scope) {
        [].forEach.call(scope.querySelectorAll('.item'), function (card) {
            card.setAttribute('draggable', 'true');
            [].forEach.call(card.querySelectorAll('img, a'), function (el) { el.setAttribute('draggable', 'false'); });
        });
        syncCards(scope);
    }
    function syncCards(scope) {
        var fav = read();
        [].forEach.call((scope || document).querySelectorAll('.item'), function (card) {
            var id = idOfCard(card); if (!id) { return; }
            var on = fav.indexOf(id) > -1;
            card.classList.toggle('in-fav', on);
            var b = card.querySelector('.favorite-btn');
            if (b) {
                b.classList.toggle('is-fav', on);
                b.setAttribute('aria-pressed', on ? 'true' : 'false');
                b.setAttribute('title', on ? 'Убрать из избранного' : 'В избранное');
            }
        });
    }

    var dock = null, dockCount = null, dragging = false;
    function updateDock() { if (dockCount) { var n = read().length; dockCount.textContent = n; dock.setAttribute('aria-label', 'Избранное: ' + n + '. Перетащите сюда карточку товара'); } }

    function buildDock() {
        dock = document.createElement('a');
        dock.className = 'fav-dock';
        dock.href = root + 'favorite.html';
        dock.innerHTML =
            '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>' +
            '<span class="fav-dock-text">Избранное</span><b class="fav-dock-count">0</b>' +
            '<span class="fav-dock-hint">В избранное</span>';
        var wrap = document.getElementById('dnd-docks');
        if (!wrap) { wrap = document.createElement('div'); wrap.id = 'dnd-docks'; wrap.className = 'dnd-docks'; document.body.appendChild(wrap); }
        wrap.appendChild(dock);
        dockCount = dock.querySelector('.fav-dock-count');
        updateDock();

        dock.addEventListener('dragenter', function (e) { if (dragging) { e.preventDefault(); dock.classList.add('over'); } });
        dock.addEventListener('dragover', function (e) { if (dragging) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; dock.classList.add('over'); } });
        dock.addEventListener('dragleave', function (e) { if (!dock.contains(e.relatedTarget)) { dock.classList.remove('over'); } });
        dock.addEventListener('drop', function (e) {
            if (!dragging) { return; }
            e.preventDefault();
            var data = e.dataTransfer.getData('text/plain') || '';
            var m = /^lolita-product:(\d+)\|(.*)$/.exec(data);
            endDrag();
            if (!m) { return; }
            toast(Store.add(m[1]) ? addedText(m[2], true) : m[2] + ' — уже в избранном');
        });
    }
    function endDrag() {
        dragging = false;
        document.body.classList.remove('dnd-active');
        if (dock) { dock.classList.remove('over'); }
        [].forEach.call(document.querySelectorAll('.item.dragging'), function (c) { c.classList.remove('dragging'); });
    }

    var catalogCards = document.querySelector('.items, #search-results');
    if (catalogCards) {
        prepareCards(document);
        buildDock();

        /* карточки, которые поиск рисует позже */
        var sr = document.getElementById('search-results');
        if (sr && window.MutationObserver) {
            new MutationObserver(function () { prepareCards(sr); }).observe(sr, { childList: true });
        }

        document.addEventListener('dragstart', function (e) {
            var card = e.target.closest ? e.target.closest('.item') : null;
            if (!card) { return; }
            var id = idOfCard(card); if (!id) { return; }
            dragging = true;
            e.dataTransfer.effectAllowed = 'copy';
            e.dataTransfer.setData('text/plain', 'lolita-product:' + id + '|' + titleOfCard(card));
            var img = card.querySelector('.imgCatalog');
            if (img && e.dataTransfer.setDragImage) { e.dataTransfer.setDragImage(img, img.width / 2, 40); }
            card.classList.add('dragging');
            document.body.classList.add('dnd-active');
        });
        document.addEventListener('dragend', endDrag);

        /* сердечко на карточке */
        document.addEventListener('click', function (e) {
            var btn = e.target.closest ? e.target.closest('.favorite-btn') : null;
            if (!btn) { return; }
            var card = btn.closest('.item'); if (!card) { return; }
            var id = idOfCard(card); if (!id) { return; }
            e.preventDefault();
            toast(addedText(titleOfCard(card), Store.toggle(id)));
        });
    }

    /* ---------- страница товара ---------- */
    var m = /itemCard-(\d+)\.html/.exec(location.pathname);
    var pdpButtons = document.querySelectorAll('.pdp-fav, .btn-fav');
    if (m && pdpButtons.length) {
        var pid = m[1];
        var h1 = document.querySelector('h1');
        var ptitle = h1 ? h1.textContent.trim() : 'Товар';
        var syncPdp = function () {
            var on = Store.has(pid);
            [].forEach.call(pdpButtons, function (b) {
                b.classList.toggle('is-fav', on);
                b.setAttribute('aria-pressed', on ? 'true' : 'false');
                var label = b.querySelector('span');
                if (label) { label.textContent = on ? 'В избранном' : 'В избранное'; }
                if (b.classList.contains('pdp-fav')) { b.setAttribute('aria-label', on ? 'Убрать из избранного' : 'Добавить в избранное'); }
            });
        };
        [].forEach.call(pdpButtons, function (b) {
            b.addEventListener('click', function (e) { e.preventDefault(); toast(addedText(ptitle, Store.toggle(pid))); });
        });
        syncPdp();
        window.addEventListener('lolita:favorites', syncPdp);
        window.addEventListener('storage', syncPdp);
    }

    /* ---------- обновления при изменении ---------- */
    function refresh() { updateDock(); syncCards(document); }
    window.addEventListener('lolita:favorites', refresh);
    window.addEventListener('storage', refresh);
})();
