/* Шапка сайта. Подключается на каждой странице одной строкой:
       <script src="js/header.js"></script>
   Чтобы изменить меню, логотип или значки, правьте только этот файл,
   изменения появятся сразу на всех страницах. */
(function () {
    'use strict';

    var script = document.currentScript;
    if (!script) { return; }

    /* адрес корня сайта определяется по расположению этого файла,
       поэтому шапка одинаково работает и на страницах из папки products/ */
    var root = script.src.replace(/js\/header\.js(\?.*)?$/, '');
    var file = decodeURIComponent(location.pathname.split('/').pop() || 'index.html');
    var isHome = (file === 'index.html');

    var activeCatalog = /^catalog/.test(file);
    var activeAbout = (file === 'aboutUs.html');
    var activeContacts = (file === 'contacts.html');

    function cls(isActive) { return isActive ? ' active' : ''; }
    function cur(isActive) { return isActive ? ' aria-current="page"' : ''; }

    /* на главной шапка лежит поверх фото: светлый логотип и белые значки */
    var logo = root + 'assets/logo/' + (isHome ? 'lolita-cream.png' : 'lolita-green.png');
    var icon = function (name) { return root + 'assets/icons/' + name + (isHome ? '' : 'dark') + '.png'; };
    var searchColor = isHome ? '#FFFFFF' : '#233319';

    var html = [
        '<a class="skip-link" href="#content">Перейти к основному содержимому</a>',
        '<header class="header" data-page="' + file + '">',
        '<div class="container">',
        '<div class="header-line">',
        '<div class="heder-logo">',
        '<a href="' + root + 'index.html"><img src="' + logo + '" class="imageLogotip" alt="Lolita"></a>',
        '</div>',
        '<nav class="nav" aria-label="Основная навигация">',
        '<a href="' + root + 'catalog.html" class="nav-catalog' + cls(activeCatalog) + '"' + cur(activeCatalog) + '>Каталог</a>',
        '<a href="' + root + 'aboutUs.html" class="nav-aboutus' + cls(activeAbout) + '"' + cur(activeAbout) + '>О нас</a>',
        '<a href="' + root + 'contacts.html" class="nav-contacts' + cls(activeContacts) + '"' + cur(activeContacts) + '>Контакты</a>',
        '</nav>',
        '<div class="nav-icon">',
        '<a href="' + root + 'catalog.html?search=1" class="search-link" aria-label="Поиск по магазину" title="Поиск"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="' + searchColor + '" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg></a>',
        '<a href="' + root + 'sign_in.html"><img src="' + icon('user') + '" alt="Профиль"></a>',
        '<a href="' + root + 'favorite.html"><img src="' + icon('heart') + '" alt="Избранное"><span class="cnt fav-cnt" hidden>0</span></a>',
        '<a href="' + root + 'cart.html"><img src="' + icon('bag') + '" alt="Корзина"><span class="cnt cart-cnt" hidden>0</span></a>',
        '</div>',
        '</div>',
        '</div>',
        '</header>',
        '<header class="header-mobile" data-page="' + file + '">',
        '<div class="mobile-container">',
        '<input type="checkbox" id="burger-toggle" class="burger-toggle">',
        '<div class="mobile-header-line">',
        '<div class="mobile-logo">',
        '<a href="' + root + 'index.html"><img src="' + root + 'assets/logo/lolita-mono.png" alt="Lolita"></a>',
        '</div>',
        '<label for="burger-toggle" class="burger-btn" aria-label="Меню">',
        '<span></span>',
        '<span></span>',
        '<span></span>',
        '</label>',
        '</div>',
        '<nav class="mobile-nav">',
        '<ul>',
        '<li><a href="' + root + 'catalog.html">Каталог</a></li>',
        '<li><a href="' + root + 'catalog.html?search=1">Поиск</a></li>',
        '<li><a href="' + root + 'aboutUs.html">О нас</a></li>',
        '<li><a href="' + root + 'contacts.html">Контакты</a></li>',
        '<li><a href="' + root + 'sign_in.html">Профиль</a></li>',
        '<li><a href="' + root + 'favorite.html">Избранное</a></li>',
        '<li><a href="' + root + 'cart.html">Корзина</a></li>',
        '</ul>',
        '</nav>',
        '</div>',
        '</header>'
    ].join('\n');

    /* вставка в то место страницы, где подключён скрипт (без мерцания и сдвигов) */
    script.insertAdjacentHTML('beforebegin', html);

    /* число товаров в избранном на значке-сердечке */
    function updateBadge() {
        var n = 0;
        try { n = JSON.parse(localStorage.getItem('lolita_favorites') || '[]').length; } catch (e) { n = 0; }
        [].forEach.call(document.querySelectorAll('.fav-cnt'), function (el) {
            el.textContent = n > 99 ? '99+' : n;
            el.hidden = n === 0;
        });
        [].forEach.call(document.querySelectorAll('.nav-icon a[href$="favorite.html"]'), function (a) {
            a.setAttribute('aria-label', n ? 'Избранное: ' + n : 'Избранное');
        });
        /* число единиц товара в корзине на значке-сумке */
        var c = 0;
        try { c = JSON.parse(localStorage.getItem('lolita_cart') || '[]').reduce(function (s, x) { return s + (x.qty || 0); }, 0); } catch (e) { c = 0; }
        [].forEach.call(document.querySelectorAll('.cart-cnt'), function (el) {
            el.textContent = c > 99 ? '99+' : c;
            el.hidden = c === 0;
        });
        [].forEach.call(document.querySelectorAll('.nav-icon a[href$="cart.html"]'), function (a) {
            a.setAttribute('aria-label', c ? 'Корзина: ' + c : 'Корзина');
        });
    }
    updateBadge();
    window.addEventListener('lolita:favorites', updateBadge);
    window.addEventListener('lolita:cart', updateBadge);
    window.addEventListener('storage', updateBadge);
})();
