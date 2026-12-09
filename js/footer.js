/* Подвал сайта. Подключается на каждой странице одной строкой:
       <script src="js/footer.js"></script>
   Здесь же находится информация о разработчике: замените ФИО, e-mail и Telegram
   на свои, и изменения появятся на всех страницах. */
(function () {
    'use strict';

    var script = document.currentScript;
    if (!script) { return; }
    var root = script.src.replace(/js\/footer\.js(\?.*)?$/, '');

    var html = [
        '<footer class="footer">',
        '<div class="wrapper footerw">',
        '<div class="foot-logo">',
        '<img src="' + root + 'assets/logo/lolita-cream.png" alt="Lolita">',
        '</div>',
        '<div class="politics">',
        '<a href="#" class="top">Пользовательское соглашение</a>',
        '<a href="#">Политика конфиденциальности</a>',
        '</div>',
        '<div class="connect">',
        '<a href="' + root + 'aboutUs.html" class="top">О нас</a>',
        '<a href="' + root + 'contacts.html">Контакты</a>',
        '</div>',
        '<div class="social-media">',
        '<a href="#"><img src="' + root + 'assets/icons/vk.png" alt="VK"></a>',
        '<a href="#"><img src="' + root + 'assets/icons/telegram.png" alt="Telegram"></a>',
        '<a href="#"><img src="' + root + 'assets/icons/discord.png" alt="Discord"></a>',
        '</div>',
        '</div>',
        '<div class="dev-bar">',
        '<div class="wrapper dev-info">',
        '<div class="dev-name">Разработчик сайта: <strong>Виктория Черняховская</strong></div>',
        '<div class="dev-links">',
        '<a href="mailto:vikachr19@gmail.com">vikachr19@gmail.com</a>',
        '<a href="#">Telegram: @etreshers</a>',
        '</div>',
        '<div class="dev-copy">© 2026 Lolita. Все права защищены.</div>',
        '</div>',
        '</div>',
        '</footer>'
    ].join('\n');

    script.insertAdjacentHTML('beforebegin', html);
})();
