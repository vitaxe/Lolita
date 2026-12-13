/* Корзина: хранение в localStorage, добавление товаров и страница cart.html.
   Добавить товар можно:
   - на странице товара кнопкой «В корзину» (с выбором размера и количества);
   - в каталоге кнопкой-сумкой на карточке или перетаскиванием карточки на кнопку «Корзина».
   На странице корзины можно менять размер и количество, удалять товары и оформить заказ. */
(function () {
    'use strict';

    var KEY = 'lolita_cart';
    var MAX_QTY = 20;
    var script = document.currentScript;
    var root = script ? script.src.replace(/js\/cart\.js(\?.*)?$/, '') : '';

    /* ---------- хранилище: список строк {id, size, qty} ---------- */
    function clean(a) {
        return (Array.isArray(a) ? a : []).filter(function (x) {
            return x && x.id != null && x.qty >= 1;
        }).map(function (x) {
            return { id: String(x.id), size: String(x.size || ''), qty: Math.min(MAX_QTY, Math.floor(x.qty)) };
        });
    }
    function read() {
        try { return clean(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch (e) { return []; }
    }
    function write(list) {
        try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* localStorage недоступен */ }
        window.dispatchEvent(new CustomEvent('lolita:cart'));
    }
    function find(list, id, size) {
        for (var i = 0; i < list.length; i++) { if (list[i].id === String(id) && list[i].size === String(size || '')) { return list[i]; } }
        return null;
    }
    var Cart = window.LolitaCart = {
        get: read,
        count: function () { return read().reduce(function (s, x) { return s + x.qty; }, 0); },
        add: function (id, size, qty) {
            var list = read(), line = find(list, id, size);
            qty = Math.max(1, qty || 1);
            if (line) { line.qty = Math.min(MAX_QTY, line.qty + qty); }
            else { list.push({ id: String(id), size: String(size || ''), qty: Math.min(MAX_QTY, qty) }); }
            write(list);
        },
        setQty: function (id, size, qty) {
            var list = read(), line = find(list, id, size);
            if (!line) { return; }
            line.qty = Math.min(MAX_QTY, Math.max(1, qty));
            write(list);
        },
        setSize: function (id, oldSize, newSize) {
            var list = read(), line = find(list, id, oldSize), other = find(list, id, newSize);
            if (!line || oldSize === newSize) { return; }
            if (other) { other.qty = Math.min(MAX_QTY, other.qty + line.qty); list.splice(list.indexOf(line), 1); }
            else { line.size = String(newSize || ''); }
            write(list);
        },
        remove: function (id, size) { write(read().filter(function (x) { return !(x.id === String(id) && x.size === String(size || '')); })); },
        clear: function () { write([]); }
    };

    var DATA = window.LOLITA_PRODUCTS || [];
    var byId = {};
    DATA.forEach(function (p) { byId[String(p.id)] = p; });

    function money(v) { return new Intl.NumberFormat('ru-RU').format(v) + '\u00a0₽'; }
    function esc(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function toast(text, withLink) {
        if (window.LolitaToast) { window.LolitaToast(text, withLink ? { href: root + 'cart.html', label: 'Перейти в корзину' } : null); }
    }

    /* ======================= КАТАЛОГ ======================= */
    var catalogCards = document.querySelector('.items, #search-results');
    if (catalogCards) {
        var idOfCard = function (card) {
            var a = card.querySelector('.pic-link, .name');
            var m = a && /itemCard-(\d+)/.exec(a.getAttribute('href') || '');
            return m ? m[1] : null;
        };
        var titleOfCard = function (card) { var n = card.querySelector('.name'); return n ? n.textContent.trim() : 'Товар'; };
        var addFromCatalog = function (id, title) {
            var p = byId[id];
            Cart.add(id, '', 1);
            var note = p && p.sizes && p.sizes.length ? ' Размер выберите в корзине.' : '';
            toast(title + ' — добавлено в корзину.' + note, true);
        };

        /* кнопка-сумка на карточке */
        var markCards = function () {
            var ids = Cart.get().map(function (x) { return x.id; });
            [].forEach.call(document.querySelectorAll('.item'), function (card) {
                var id = idOfCard(card), b = card.querySelector('.go-to-card');
                if (!id || !b) { return; }
                var on = ids.indexOf(id) > -1;
                b.classList.toggle('is-cart', on);
                b.setAttribute('title', on ? 'В корзине. Добавить ещё' : 'В корзину');
                b.setAttribute('aria-label', 'Добавить в корзину: ' + titleOfCard(card));
                card.classList.toggle('in-cart', on);
            });
        };
        document.addEventListener('click', function (e) {
            var btn = e.target.closest ? e.target.closest('.go-to-card') : null;
            if (!btn) { return; }
            var card = btn.closest('.item'); if (!card) { return; }
            var id = idOfCard(card); if (!id) { return; }
            e.preventDefault();
            addFromCatalog(id, titleOfCard(card));
        });
        var sr = document.getElementById('search-results');
        if (sr && window.MutationObserver) { new MutationObserver(markCards).observe(sr, { childList: true }); }

        /* кнопка «Корзина» — приёмник для перетаскивания */
        var wrap = document.getElementById('dnd-docks');
        if (!wrap) { wrap = document.createElement('div'); wrap.id = 'dnd-docks'; wrap.className = 'dnd-docks'; document.body.appendChild(wrap); }
        var dock = document.createElement('a');
        dock.className = 'fav-dock cart-dock';
        dock.href = root + 'cart.html';
        dock.innerHTML =
            '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>' +
            '<span class="fav-dock-text">Корзина</span><b class="fav-dock-count">0</b>' +
            '<span class="fav-dock-hint">В корзину</span>';
        wrap.appendChild(dock);
        var dockCount = dock.querySelector('.fav-dock-count');
        var updateDock = function () {
            var n = Cart.count();
            dockCount.textContent = n;
            dock.setAttribute('aria-label', 'Корзина: ' + n + '. Перетащите сюда карточку товара');
        };
        var active = function () { return document.body.classList.contains('dnd-active'); };
        dock.addEventListener('dragenter', function (e) { if (active()) { e.preventDefault(); dock.classList.add('over'); } });
        dock.addEventListener('dragover', function (e) { if (active()) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; dock.classList.add('over'); } });
        dock.addEventListener('dragleave', function (e) { if (!dock.contains(e.relatedTarget)) { dock.classList.remove('over'); } });
        dock.addEventListener('drop', function (e) {
            if (!active()) { return; }
            e.preventDefault();
            var m = /^lolita-product:(\d+)\|(.*)$/.exec(e.dataTransfer.getData('text/plain') || '');
            dock.classList.remove('over');
            if (m) { addFromCatalog(m[1], m[2]); }
        });
        document.addEventListener('dragend', function () { dock.classList.remove('over'); });
        updateDock(); markCards();
        window.addEventListener('lolita:cart', function () { updateDock(); markCards(); });
        window.addEventListener('storage', function () { updateDock(); markCards(); });
    }

    /* ======================= СТРАНИЦА ТОВАРА ======================= */
    var pm = /itemCard-(\d+)\.html/.exec(location.pathname);
    var addButtons = document.querySelectorAll('.pdp-cta .btn-main, .buybar .btn-main');
    if (pm && addButtons.length) {
        var pid = pm[1];
        var h1 = document.querySelector('h1');
        var ptitle = h1 ? h1.textContent.trim() : 'Товар';
        var chips = document.querySelector('.sizes-chips');
        var errEl = null;
        if (chips) {
            errEl = document.createElement('p');
            errEl.className = 'pdp-error';
            errEl.setAttribute('role', 'alert');
            errEl.hidden = true;
            errEl.textContent = 'Выберите размер';
            chips.parentNode.appendChild(errEl);
            chips.addEventListener('change', function () { errEl.hidden = true; });
        }
        [].forEach.call(addButtons, function (btn) {
            btn.addEventListener('click', function (e) {
                e.preventDefault();
                var size = '';
                if (chips) {
                    var r = document.querySelector('.size-radio:checked');
                    if (!r) {
                        errEl.hidden = false;
                        var first = chips.querySelector('.size-radio');
                        if (first) { first.focus({ preventScroll: true }); }
                        chips.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        return;
                    }
                    var lab = document.querySelector('label[for="' + r.id + '"]');
                    size = lab ? lab.textContent.trim() : '';
                }
                var qi = document.querySelector('.qty input');
                var qty = qi ? Math.min(10, Math.max(1, parseInt(qi.value, 10) || 1)) : 1;
                Cart.add(pid, size, qty);
                toast(ptitle + ' — добавлено в корзину' + (size ? ' (размер ' + size + ')' : '') + (qty > 1 ? ', ' + qty + ' шт.' : ''), true);
            });
        });
    }

    /* ======================= СТРАНИЦА КОРЗИНЫ ======================= */
    var listEl = document.getElementById('cart-list');
    if (listEl) {
        var summary = document.getElementById('cart-summary');
        var emptyEl = document.getElementById('cart-empty');
        var totalEl = document.getElementById('cart-total');
        var infoEl = document.getElementById('cart-info');
        var msgEl = document.getElementById('cart-msg');
        var liveEl = document.getElementById('cart-live');
        var clearBtn = document.getElementById('cart-clear');
        var form = document.getElementById('cart-form');
        var flagged = false;

        var say = function (t) { if (liveEl) { liveEl.textContent = ''; liveEl.textContent = t; } };
        var lineHtml = function (line, p) {
            var unit = p.final, sum = unit * line.qty;
            var sized = p.sizes && p.sizes.length;
            var sizeHtml;
            if (sized) {
                var opts = '<option value=""' + (line.size ? '' : ' selected') + '>Выберите</option>' + p.sizes.map(function (s) {
                    return '<option value="' + esc(s) + '"' + (s === line.size ? ' selected' : '') + '>' + esc(s) + '</option>';
                }).join('');
                sizeHtml = '<label class="size-pick">Размер: <select data-size aria-label="Размер: ' + esc(p.title) + '"' + (!line.size && flagged ? ' class="need"' : '') + '>' + opts + '</select></label>';
            } else {
                sizeHtml = 'Размеры не указаны';
            }
            return '<div class="card" data-id="' + esc(line.id) + '" data-size="' + esc(line.size) + '">' +
                '<div class="card-left"><a href="' + esc(p.url) + '"><img src="' + esc(p.img) + '" alt="' + esc(p.title) + '"></a></div>' +
                '<div class="card-right"><h3><a href="' + esc(p.url) + '">' + esc(p.title) + '</a></h3>' +
                '<p class="description">' + sizeHtml + '</p>' +
                '<div class="price-block"><span class="price">' + money(sum) + (line.qty > 1 ? ' <small class="unit">' + money(unit) + ' × ' + line.qty + '</small>' : '') + '</span>' +
                '<div class="quantity-control" role="group" aria-label="Количество">' +
                '<button type="button" data-q="-1" aria-label="Меньше">−</button>' +
                '<input type="number" value="' + line.qty + '" min="1" max="' + MAX_QTY + '" aria-label="Количество: ' + esc(p.title) + '">' +
                '<button type="button" data-q="1" aria-label="Больше">+</button></div></div></div>' +
                '<div class="delete-btn"><a href="#" data-remove role="button" aria-label="Удалить из корзины: ' + esc(p.title) + '" title="Удалить"><img src="assets/icons/trash.png" alt=""></a></div>' +
                '</div>';
        };
        var render = function () {
            var lines = Cart.get().filter(function (l) { return byId[l.id]; });
            var total = 0, qty = 0;
            listEl.innerHTML = lines.map(function (l) {
                var p = byId[l.id]; total += p.final * l.qty; qty += l.qty;
                return lineHtml(l, p);
            }).join('');
            var has = lines.length > 0;
            emptyEl.hidden = has; summary.hidden = !has;
            totalEl.textContent = money(total);
            infoEl.textContent = has ? 'Товаров в заказе: ' + qty : '';
        };

        var lineOf = function (el) {
            var c = el.closest('.card'); return c ? { id: c.getAttribute('data-id'), size: c.getAttribute('data-size') } : null;
        };
        listEl.addEventListener('click', function (e) {
            var rm = e.target.closest('[data-remove]');
            if (rm) { e.preventDefault(); var l = lineOf(rm), p = byId[l.id]; Cart.remove(l.id, l.size); say((p ? p.title : 'Товар') + ' — удалено из корзины'); return; }
            var q = e.target.closest('[data-q]');
            if (q) {
                var ln = lineOf(q), cur = Cart.get().filter(function (x) { return x.id === ln.id && x.size === ln.size; })[0];
                if (cur) { Cart.setQty(ln.id, ln.size, cur.qty + parseInt(q.getAttribute('data-q'), 10)); }
            }
        });
        listEl.addEventListener('change', function (e) {
            var l = lineOf(e.target); if (!l) { return; }
            if (e.target.matches('[data-size]')) { Cart.setSize(l.id, l.size, e.target.value); }
            else if (e.target.matches('input[type="number"]')) { Cart.setQty(l.id, l.size, parseInt(e.target.value, 10) || 1); }
        });
        clearBtn.addEventListener('click', function () { Cart.clear(); say('Корзина очищена'); });

        /* оформление заказа: проверяем размеры, затем очищаем корзину и переходим дальше */
        form.addEventListener('submit', function (e) {
            var lines = Cart.get().filter(function (l) { return byId[l.id]; });
            if (!lines.length) { e.preventDefault(); return; }
            var missing = lines.filter(function (l) { var p = byId[l.id]; return p.sizes && p.sizes.length && !l.size; });
            if (missing.length) {
                e.preventDefault();
                flagged = true; render();
                msgEl.textContent = 'Выберите размер у отмеченных товаров, чтобы оформить заказ.';
                msgEl.hidden = false;
                var bad = listEl.querySelector('select.need'); if (bad) { bad.focus(); }
                return;
            }
            Cart.clear();   /* форма отправится на страницу «Заказ оформлен» */
        });
        window.addEventListener('lolita:cart', function () { msgEl.hidden = true; render(); });
        window.addEventListener('storage', render);
        render();
    }

    window.addEventListener('lolita:cart', function () { /* значок в шапке обновляет header.js */ });
})();
