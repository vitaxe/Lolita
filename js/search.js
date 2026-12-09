/* Внутренний поиск по магазину (каталог). Данные берутся из js/products.js */
(function () {
    'use strict';

    var DATA = window.LOLITA_PRODUCTS || [];
    var $ = function (id) { return document.getElementById(id); };

    var form = $('search-form'), input = $('search-input'), clearBtn = $('search-clear'),
        sortSel = $('search-sort'), hints = $('search-hints'), statusEl = $('search-status'),
        box = $('search-results'), catalog = $('catalog-items'), suggest = $('search-suggest');
    if (!form || !input || !box || !catalog) { return; }

    /* ---------- текст ---------- */
    function norm(s) { return String(s).toLowerCase().replace(/ё/g, 'е'); }
    function words(s) { return norm(s).split(/[^a-zа-я0-9]+/).filter(Boolean); }
    function esc(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function commonPrefix(a, b) {
        var n = Math.min(a.length, b.length), i = 0;
        while (i < n && a.charAt(i) === b.charAt(i)) { i++; }
        return i;
    }
    /* слово запроса q подходит слову документа d (с учётом окончаний: платье / платья / платьев) */
    function wordMatch(q, d) {
        if (/^\d+$/.test(q)) { return d.indexOf(q) === 0; }
        if (d.indexOf(q) === 0) { return true; }
        if (q.length < 4) { return false; }
        var cp = commonPrefix(q, d);
        return cp >= Math.max(3, q.length - 2) && (d.length - cp) <= 3;
    }
    function money(v) {
        return new Intl.NumberFormat('ru-RU').format(v) + '\u00a0₽';
    }
    function plural(n, a, b, c) {
        var m10 = n % 10, m100 = n % 100;
        if (m10 === 1 && m100 !== 11) { return a; }
        if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) { return b; }
        return c;
    }

    /* ---------- индекс ---------- */
    var INDEX = DATA.map(function (p) {
        var flags = [];
        if (p.sale > 0) { flags.push('скидка скидки акция распродажа sale'); }
        if (p.isNew) { flags.push('новинка новинки новый новая новое'); }
        return {
            p: p,
            title: words(p.title),
            kw: words(p.typeLabel + ' ' + p.keywords + ' ' + flags.join(' ')),
            chars: words(p.chars + ' ' + (p.sizes || []).join(' ') + ' размер'),
            desc: words(p.desc),
            nums: [String(p.cost), String(Math.round(p.final))]
        };
    });

    /* ---------- разбор запроса: слова + «до N» / «от N» ---------- */
    function parseQuery(raw) {
        var q = norm(raw), max = null, min = null, m;
        q = q.replace(/(?:^|\s)до\s*(\d[\d\s]*)/g, function (s, n) { max = parseInt(n.replace(/\s/g, ''), 10); return ' '; });
        q = q.replace(/(?:^|\s)от\s*(\d[\d\s]*)/g, function (s, n) { min = parseInt(n.replace(/\s/g, ''), 10); return ' '; });
        return { tokens: words(q), max: max, min: min };
    }

    function search(raw) {
        var pq = parseQuery(raw);
        if (!pq.tokens.length && pq.max === null && pq.min === null) { return { items: [], pq: pq }; }
        var res = [];
        INDEX.forEach(function (it) {
            var score = 0, ok = true;
            pq.tokens.forEach(function (t) {
                if (!ok) { return; }
                var best = 0;
                it.title.forEach(function (w) { if (wordMatch(t, w)) { best = Math.max(best, 10); } });
                it.kw.forEach(function (w) { if (wordMatch(t, w)) { best = Math.max(best, 6); } });
                it.chars.forEach(function (w) { if (wordMatch(t, w)) { best = Math.max(best, 4); } });
                it.desc.forEach(function (w) { if (wordMatch(t, w)) { best = Math.max(best, 2); } });
                if (/^\d{3,}$/.test(t)) { it.nums.forEach(function (n) { if (n.indexOf(t) === 0) { best = Math.max(best, 5); } }); }
                if (best === 0) { ok = false; } else { score += best; }
            });
            if (!ok) { return; }
            if (pq.max !== null && it.p.final > pq.max) { return; }
            if (pq.min !== null && it.p.final < pq.min) { return; }
            res.push({ p: it.p, score: score });
        });
        return { items: res, pq: pq };
    }

    /* ---------- вывод ---------- */
    function highlight(title, tokens) {
        return esc(title).replace(/[A-Za-zА-Яа-яЁё0-9]+/g, function (w) {
            var n = norm(w);
            var hit = tokens.some(function (t) { return !/^\d+$/.test(t) && wordMatch(t, n); });
            return hit ? '<mark class="hl">' + w + '</mark>' : w;
        });
    }
    function card(p, tokens) {
        var price = p.sale > 0
            ? '<div class="price_new"><del class="price_del">' + money(p.cost) + '</del><div class="price">' + money(p.final) + '</div></div>'
            : '<div class="price">' + money(p.cost) + '</div>';
        var tags = (p.isNew ? '<span class="tag tag-new">Новинка</span>' : '') +
                   (p.sale > 0 ? '<span class="tag tag-sale">−' + p.sale + '%</span>' : '');
        return '<div class="item">' +
            '<div class="pic-side">' +
            '<a href="' + esc(p.url) + '" class="pic-link"><img src="' + esc(p.img) + '" alt="' + esc(p.title) + '" class="imgCatalog" loading="lazy"></a>' +
            '<div class="tags">' + tags + '</div>' +
            '<div class="pick-btns pick-btns-item">' +
            '<a href="' + esc(p.url) + '" class="go-to-card" title="Открыть"><img src="assets/icons/catalogbag.png" alt="Перейти в карточку"></a>' +
            '<a href="favorite.html" class="favorite-btn" title="В избранное"><img src="assets/icons/catalogheart.png" alt="В избранное"></a>' +
            '</div></div>' +
            '<div class="text-side">' +
            '<span class="item-type">' + esc(p.typeLabel) + '</span>' +
            '<a href="' + esc(p.url) + '" class="name">' + highlight(p.title, tokens) + '</a>' + price +
            '</div></div>';
    }

    function render(raw) {
        var q = raw.trim();
        clearBtn.hidden = !q;
        if (!q) {
            box.hidden = true; box.innerHTML = '';
            catalog.hidden = false;
            sortSel.hidden = true;
            statusEl.textContent = '';
            return;
        }
        var r = search(q), items = r.items.slice();
        var mode = sortSel.value;
        if (mode === 'asc') { items.sort(function (a, b) { return a.p.final - b.p.final; }); }
        else if (mode === 'desc') { items.sort(function (a, b) { return b.p.final - a.p.final; }); }
        else { items.sort(function (a, b) { return b.score - a.score || a.p.final - b.p.final; }); }

        catalog.hidden = true;
        box.hidden = false;
        sortSel.hidden = items.length < 2;

        var extra = [];
        if (r.pq.min !== null) { extra.push('от ' + money(r.pq.min)); }
        if (r.pq.max !== null) { extra.push('до ' + money(r.pq.max)); }
        var cond = extra.length ? ' (' + extra.join(', ') + ')' : '';

        if (!items.length) {
            box.innerHTML = '<div class="note_tovar">Ничего не найдено</div>';
            statusEl.textContent = 'По запросу «' + q + '» ничего не найдено. Проверьте написание или попробуйте: платье, парик, туфли.';
            return;
        }
        box.innerHTML = items.map(function (x) { return card(x.p, r.pq.tokens); }).join('');
        statusEl.textContent = 'По запросу «' + q + '»' + cond + ' ' +
            plural(items.length, 'найден', 'найдено', 'найдено') + ' ' + items.length + ' ' +
            plural(items.length, 'товар', 'товара', 'товаров');
    }

    /* ---------- события ---------- */
    var timer = null;
    function syncUrl(q) {
        try {
            var url = q ? location.pathname + '?q=' + encodeURIComponent(q) : location.pathname;
            history.replaceState(null, '', url);
        } catch (e) { /* file:// и т. п. — не критично */ }
    }
    function run() { render(input.value); syncUrl(input.value.trim()); }

    input.addEventListener('input', function () {
        clearTimeout(timer);
        timer = setTimeout(run, 120);
    });
    form.addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(timer); run(); });
    clearBtn.addEventListener('click', function () { input.value = ''; run(); input.focus(); });
    sortSel.addEventListener('change', run);
    input.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && input.value) { input.value = ''; run(); }
    });
    if (hints) {
        hints.addEventListener('click', function (e) {
            var b = e.target.closest('button[data-q]');
            if (!b) { return; }
            input.value = b.getAttribute('data-q');
            run();
            input.focus();
        });
    }

    /* подсказки браузера по названиям товаров */
    if (suggest) {
        suggest.innerHTML = DATA.map(function (p) { return '<option value="' + esc(p.title) + '">'; }).join('');
    }

    /* старт: ?q=... из адреса или ?search=1 из шапки */
    var params = new URLSearchParams(location.search);
    var q0 = params.get('q');
    if (q0) { input.value = q0; render(q0); }
    if (params.has('search') || q0) {
        input.focus({ preventScroll: false });
        if (params.has('search')) { form.scrollIntoView({ block: 'center' }); }
    }
})();
