# Сайт «7 граней силы» — Александр Новиков / ООО «БЕРЕГ»

Чистый HTML + CSS + vanilla JS. Загрузите содержимое папки `site/` в корень хостинга (нужен PHP 7.4+ только для оплаты).

```
index.html            — одностраничник
css/styles.css        — стили (+ стили страниц документов)
js/app.js             — программа (49 уроков), модалки, ROBOKASSA_CONFIG, TARIFFS
(политика конфиденциальности — Google Документ, см. DOCS.privacy в js/app.js)
docs/refund.html      — условия оказания услуг и возврата
success.html/fail.html— страницы Success URL / Fail URL Robokassa
robokassa/config.php  — пароли №1/№2, цены, СНО (только на сервере)
robokassa/sign.php    — расчёт SignatureValue, InvId, Receipt
robokassa/result.php  — Result URL (проверка оплаты, ответ OK{InvId})
img/amulet.jpg        — заменить на оригинальное фото в высоком разрешении
```

Оферта, политика конфиденциальности, политика обработки ПДн, согласие на обработку ПДн и политика cookie — Google Документы (ссылки в `index.html`, `docs/refund.html` и `DOCS` в `js/app.js`).

## Перед модерацией
Найдите и заполните все `[ЗАПОЛНИТЬ…]` (ОГРН, юр. адрес, телефон, мессенджер, лицензия — или удалите строку, стоимость сессии в условиях возврата).
Проверьте сроки доступа (6 / 12 мес.) и СНО в `robokassa/config.php`.

## Включение оплаты
1. ЛК Robokassa: Result URL `https://novikovsila.ru/robokassa/result.php` (POST), Success URL `https://novikovsila.ru/success.html`, Fail URL `https://novikovsila.ru/fail.html`, хеш MD5.
2. `robokassa/config.php`: merchant_login, password1, password2, is_test.
3. `js/app.js` → `ROBOKASSA_CONFIG.enabled = true`, `merchantLogin`.
4. Протестируйте с `is_test = 1`, затем переключите на `0`.

Пока `enabled: false`, форма работает как заявка (письмо на Novikov.sila7@gmail.com).
