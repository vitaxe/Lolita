/* Слайдер на главной: переключение работает на CSS (radio + label),
   этот скрипт добавляет только автопрокрутку. Наведите мышь — она останавливается. */
(function () {
    'use strict';
    var box = document.getElementById('home-slider');
    if (!box) { return; }
    var radios = box.querySelectorAll('.slider-radio');
    if (radios.length < 2) { return; }
    var paused = false, timer = null;

    function next() {
        if (paused || document.hidden) { return; }
        var cur = 0;
        radios.forEach(function (r, i) { if (r.checked) { cur = i; } });
        radios[(cur + 1) % radios.length].checked = true;
    }
    function start() { stop(); timer = setInterval(next, 5000); }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }

    box.addEventListener('mouseenter', function () { paused = true; });
    box.addEventListener('mouseleave', function () { paused = false; });
    box.addEventListener('focusin', function () { paused = true; });
    box.addEventListener('focusout', function () { paused = false; });
    /* клик по стрелке или точке — перезапускаем отсчёт */
    box.addEventListener('click', start);
    start();
})();
