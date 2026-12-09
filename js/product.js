/* Страница товара: увеличение фото при наведении и кнопки +/- у количества.
   Размеры и вкладки работают на CSS, без этого скрипта. */
(function () {
    'use strict';

    /* увеличение фото (только мышь, не сенсорные экраны) */
    var photo = document.getElementById('pdp-photo');
    if (photo && window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches) {
        var img = photo.querySelector('img');
        photo.addEventListener('mousemove', function (e) {
            var r = photo.getBoundingClientRect();
            var x = (e.clientX - r.left) / r.width * 100;
            var y = (e.clientY - r.top) / r.height * 100;
            img.style.transformOrigin = x + '% ' + y + '%';
            photo.classList.add('zoom');
        });
        photo.addEventListener('mouseleave', function () {
            photo.classList.remove('zoom');
            img.style.transformOrigin = '';
        });
    }

    /* количество */
    var qty = document.querySelector('.qty');
    if (qty) {
        var input = qty.querySelector('input');
        qty.addEventListener('click', function (e) {
            var b = e.target.closest('button[data-d]');
            if (!b) { return; }
            var v = parseInt(input.value, 10) || 1;
            v = Math.min(10, Math.max(1, v + parseInt(b.getAttribute('data-d'), 10)));
            input.value = v;
        });
        input.addEventListener('change', function () {
            var v = parseInt(input.value, 10) || 1;
            input.value = Math.min(10, Math.max(1, v));
        });
    }
})();
