/* Форма обратной связи на главной странице */
(function () {
    'use strict';

    /* Куда отправлять сообщения. Пока адрес пустой — сообщение только сохраняется
       в браузере посетителя (localStorage). Чтобы получать письма, укажите здесь URL
       вашего сервера или сервиса форм (например, Formspree): принимается POST с JSON. */
    var FEEDBACK_ENDPOINT = '';
    var STORAGE_KEY = 'lolita_feedback';

    var form = document.getElementById('feedback-form');
    if (!form) { return; }
    var done = document.getElementById('feedback-done');
    var doneText = document.getElementById('fb-done-text');
    var errEl = document.getElementById('fb-error');
    var msg = document.getElementById('fb-message');
    var counter = document.getElementById('fb-count');
    var again = document.getElementById('fb-again');
    var submitBtn = form.querySelector('.fb-submit');

    function showError(text, field) {
        errEl.textContent = text;
        errEl.hidden = false;
        if (field) { field.focus(); }
    }
    function clearError() { errEl.hidden = true; errEl.textContent = ''; }

    msg.addEventListener('input', function () {
        counter.textContent = msg.value.length + ' / 1000';
    });
    form.addEventListener('input', clearError);

    function validate() {
        var name = form.elements.name, email = form.elements.email, agree = form.elements.agree;
        if (name.value.trim().length < 2) { showError('Введите имя (не короче 2 символов).', name); return false; }
        if (!email.validity.valid || !email.value.trim()) { showError('Введите корректный email, например name@mail.ru.', email); return false; }
        if (msg.value.trim().length < 10) { showError('Сообщение должно быть не короче 10 символов.', msg); return false; }
        if (!agree.checked) { showError('Нужно согласие на обработку персональных данных.', agree); return false; }
        return true;
    }

    function save(payload) {
        try {
            var list = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
            list.push(payload);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
        } catch (e) { /* localStorage может быть недоступен */ }
    }

    function finish(text) {
        form.hidden = true;
        doneText.textContent = text;
        done.hidden = false;
        done.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        clearError();
        if (!validate()) { return; }

        var rating = form.querySelector('input[name="rating"]:checked');
        var payload = {
            topic: form.querySelector('input[name="topic"]:checked').value,
            rating: rating ? Number(rating.value) : null,
            name: form.elements.name.value.trim(),
            email: form.elements.email.value.trim(),
            message: msg.value.trim(),
            date: new Date().toISOString(),
            page: location.pathname
        };

        if (!FEEDBACK_ENDPOINT) {
            save(payload);
            finish('Спасибо, ' + payload.name + '! Ваше сообщение принято.');
            return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = 'Отправляем…';
        fetch(FEEDBACK_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify(payload)
        }).then(function (r) {
            if (!r.ok) { throw new Error('HTTP ' + r.status); }
            save(payload);
            finish('Спасибо, ' + payload.name + '! Ваше сообщение отправлено.');
        }).catch(function () {
            showError('Не удалось отправить сообщение. Проверьте соединение и попробуйте ещё раз.');
        }).then(function () {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Отправить';
        });
    });

    again.addEventListener('click', function () {
        form.reset();
        counter.textContent = '0 / 1000';
        done.hidden = true;
        form.hidden = false;
        form.elements.name.focus();
    });
})();
