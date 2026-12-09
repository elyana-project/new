/* =========================================================
   7 граней силы — app.js (vanilla JS, без зависимостей)
   ========================================================= */

/* ---------------------------------------------------------
   1. НАСТРОЙКИ ОПЛАТЫ ROBOKASSA
   ---------------------------------------------------------
   Как подключить после модерации магазина:
   1) В личном кабинете Robokassa: Технические настройки →
      MerchantLogin (идентификатор магазина), Пароль №1, Пароль №2,
      алгоритм хеша MD5, Result URL / Success URL / Fail URL.
        Result URL : https://ВАШ_ДОМЕН/robokassa/result.php  (POST)
        Success URL: https://ВАШ_ДОМЕН/success.html          (GET)
        Fail URL   : https://ВАШ_ДОМЕН/fail.html             (GET)
   2) Пароли №1 и №2 впишите ТОЛЬКО в robokassa/config.php на сервере.
      НИКОГДА не размещайте пароли в этом файле: он виден любому
      посетителю сайта.
   3) Здесь поставьте enabled: true и merchantLogin.
      Подпись SignatureValue = MD5(MerchantLogin:OutSum:InvId:Receipt:Пароль№1[:Shp_...])
      считается на сервере в robokassa/sign.php — скрипт берёт цену
      по коду тарифа на сервере (цене из браузера доверять нельзя),
      присваивает InvId, формирует чек (Receipt, 54-ФЗ) и возвращает
      готовые поля формы.
   4) Пока isTest: 1 — платежи тестовые. После активации кассы — 0.
   Если enabled: false — форма работает как заявка (без оплаты).
   --------------------------------------------------------- */
const ROBOKASSA_CONFIG = {
  enabled: true,                  // оплата включается сама, когда в robokassa/config.php вписаны пароли
  merchantLogin: 'bereg_novikov', // MerchantLogin — идентификатор магазина (справочно, берётся из config.php)
  isTest: 1,                      // 1 — тестовый режим, 0 — боевой
  culture: 'ru',
  paymentUrl: 'https://auth.robokassa.ru/Merchant/Index.aspx',
  signEndpoint: 'robokassa/sign.php', // серверный расчёт SignatureValue, InvId, Receipt
  // Ниже — справочно: эти поля формируются для каждого заказа
  // outSum:      цена тарифа, напр. '20000.00'
  // invId:       номер заказа (выдаёт сервер)
  // description: 'Тариф «Старт / Опора» — программа «7 граней силы»'
  // receipt:     { sno, items:[{ name, quantity, sum, payment_method, payment_object, tax }] }
  receipt: {
    sno: 'usn_income',            // система налогообложения ООО «БЕРЕГ» — уточните у бухгалтера
    payment_method: 'full_prepayment',
    payment_object: 'service',
    tax: 'none'                   // без НДС
  },
  supportEmail: 'Novikov.sila7@gmail.com'
};

/* Тарифы. Цены продублированы в robokassa/config.php — меняйте в обоих местах. */
const TARIFFS = {
  consult:      { name: 'Консультация / Разбор',     price: 5000,  desc: 'Персональная онлайн-диагностика точки А, разбор ситуации и запроса, вектор первых шагов.' },
  start:        { name: 'Тариф «Старт / Опора»',     price: 20000, desc: 'Модули I–III программы (21 урок), практики, задания и чек-листы для самостоятельного прохождения.' },
  breakthrough: { name: 'Тариф «Прорыв / Практика»', price: 30000, desc: 'Полная программа: 7 модулей, 49 уроков, разборы и обратная связь, план действий под вашу задачу.' },
  mentor:       { name: 'Тариф «Наставничество / Сила»', price: 40000, desc: 'Вся программа + персональное сопровождение и стратегические сессии с Александром Новиковым.' }
};

/* Документы для модального окна. Оферта, политики и согласие на обработку ПДн — Google Документы. */
const DOCS = {
  oferta:  { title: 'Публичная оферта',
             url:   'https://docs.google.com/document/d/126ng_xgXsE_Ug_Ks-FXcE_jLNoUUeV_bEktUTToL73s/edit?usp=sharing',
             embed: 'https://docs.google.com/document/d/126ng_xgXsE_Ug_Ks-FXcE_jLNoUUeV_bEktUTToL73s/preview' },
  privacy: { title: 'Политика конфиденциальности',
             url:   'https://docs.google.com/document/d/1IaOxXCpGw4P7NkC4-t0zf8M5ogblBtZ5G6V0B5AbC_Q/edit?usp=sharing',
             embed: 'https://docs.google.com/document/d/1IaOxXCpGw4P7NkC4-t0zf8M5ogblBtZ5G6V0B5AbC_Q/preview' },
  pdpolicy: { title: 'Политика обработки персональных данных',
             url:   'https://docs.google.com/document/d/1aS6Mah0xLn91K-6RMU4N0BxkQvMcz6QgG0xYK8HjR4o/edit?usp=sharing',
             embed: 'https://docs.google.com/document/d/1aS6Mah0xLn91K-6RMU4N0BxkQvMcz6QgG0xYK8HjR4o/preview' },
  consent: { title: 'Согласие на обработку персональных данных',
             url:   'https://docs.google.com/document/d/1tQdhmeNBn9vGX8emIhT-uw52RBJp4PK8FRXkQTJHB90/edit?usp=sharing',
             embed: 'https://docs.google.com/document/d/1tQdhmeNBn9vGX8emIhT-uw52RBJp4PK8FRXkQTJHB90/preview' },
  cookies: { title: 'Политика использования файлов cookie',
             url:   'https://docs.google.com/document/d/1e_zGlH1EHZA1O7AYwEMJFlIZC3--1ejGg7fF5Fvpftc/edit?usp=sharing',
             embed: 'https://docs.google.com/document/d/1e_zGlH1EHZA1O7AYwEMJFlIZC3--1ejGg7fF5Fvpftc/preview' },
  refund:  { title: 'Условия оказания услуг и возврата средств', url: 'docs/refund.html', embed: 'docs/refund.html' }
};

/* ---------------------------------------------------------
   2. ПРОГРАММА: 7 модулей × 7 уроков
   --------------------------------------------------------- */
const PROGRAM = [
  { n: 'I', title: 'Сила мысли', stage: 'Зов', lessons: [
    'Куда ты идёшь? История Петра на Аппиевой дороге. Первый шаг пути — остановиться',
    'Как устроен путь героя. Закон пути: мысль, намерение, действие, поступок, результат',
    'Желание, которое возвращается снова и снова. Как его услышать и что происходит, если откладывать',
    'Мои опоры, мои зоны роста, что помогает и что отвлекает. Спрашиваем троих близких людей',
    'Пять остановок в день: где я, что делаю, зачем. Упражнение «муха и пчела» для мыслей',
    'Цель на семь недель одной фразой. Как сформулировать так, чтобы она зацепила',
    'Пишешь себе из будущего и делаешь первый шаг в течение суток'
  ]},
  { n: 'II', title: 'Сила тела', stage: 'Сборы в дорогу', lessons: [
    'Тело — дом для всего, что ты строишь. Сначала чиним дом',
    'Как подготовиться к анализам и разговору с врачом, как читать результаты',
    'Тихое дыхание носом, утренний замер контрольной паузы, дневник дыхания',
    'Три пробежки в неделю и две силовые. Как начать, если давно не двигался',
    'Вода, белок в каждом приёме пищи, последний приём за три часа до сна',
    'Режим отбоя и два выхода в лес по часу без телефона',
    'Что ты вынес из анализов и тренировок. План на оставшиеся недели'
  ]},
  { n: 'III', title: 'Сила внутренней опоры', stage: 'Порог', lessons: [
    'Внутри нас живёт много «я». Находим того, кто отвечает за всех, и даём ему имя',
    'Выписываем голоса внутри: кто обещает, кто срывает, кто жалеет себя',
    'Почему правила держат жизнь. Верный в малом верен и во многом',
    'Семь правил, написанных от руки. На каждое — один поступок на этой неделе',
    'Что бесит в других и где это живёт во мне. Честный разбор пяти качеств',
    'Неделя без жалоб, оправданий и обсуждения других. Сказал — сделал',
    'Час в лесу в одиночку без телефона. Итоги модуля: кодекс написан, обещания выполнены'
  ]},
  { n: 'IV', title: 'Сила страха', stage: 'Главное испытание', lessons: [
    'Страх показывает, где лежит твоя сила. Единственный способ её забрать — пройти через него',
    'Десять пунктов от маленького до самого большого. Напротив каждого — действие, которое его проверяет',
    'Чем меньше боишься, тем полнее живёшь. Уроки Роберта Грина',
    'Публично называешь цель и срок, чтобы отступать стало некуда',
    'Арджуна опустил лук, Кришна ответил. Как выйти на бой, когда страшно',
    'Что из этого ты начинаешь делать уже сейчас',
    'Начинаем с одной минуты и растём. Только после согласования с врачом'
  ]},
  { n: 'V', title: 'Сила веры', stage: 'Перерождение', lessons: [
    'Поверить в Бога и поверить Богу — разные вещи. Разбор по Александру Меню',
    'Пять минут каждый раз своими словами, без пропусков',
    'Список из двадцати случаев, когда ты уже справился. Перечитываешь каждое утро',
    'Вера без дел мертва. Делаешь шаг без гарантий и не торгуешься за результат',
    'Человеку, который в тебя верил',
    'Один день без телефона и разговоров. Что остаётся, когда замолкаешь',
    'Встречаешь рассвет. Итоги недели: дело на веру сделано, день молчания пройден'
  ]},
  { n: 'VI', title: 'Сила проявленности', stage: 'Возвращение к людям', lessons: [
    'Сила, которую никто не видел, никому не помогла. Почему важно проявляться',
    'Каждый день одно видео, пост или сторис от первого лица про твой путь',
    'Говорим меньше, чем кажется нужным. Убираем «наверное», «попробую» и «как бы»',
    'Уверенность растёт из дел, а не из позы. Что у тебя за спиной',
    'Пять минут вслух перед камерой каждое утро после дыхания',
    'Прямой эфир или выступление перед людьми. Рассказываешь свою историю',
    'Без приукрашиваний, даже в мелочах. Итог: семь публикаций и один эфир'
  ]},
  { n: 'VII', title: 'Сила больших денег и связей', stage: 'Дар', lessons: [
    'Ты — среднее из пяти людей рядом. Аудит окружения: кто поднимает, кто тянет вниз',
    'Полный учёт за месяц. Куда уходит и откуда приходит',
    'Одна новая цена или предложение, озвученное живому человеку',
    'Как строится репутация и почему важно приходить с пользой, а не с просьбой',
    'Список из десяти людей и три встречи за неделю',
    'Десять процентов дохода недели на помощь тому, кому тяжелее',
    'Финальный замер по пунктам первой недели. Вскрываешь письмо, пишешь план на следующие дни'
  ]}
];

/* ---------------------------------------------------------
   3. ИНТЕРФЕЙС
   --------------------------------------------------------- */
document.documentElement.classList.add('js');

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rub = (n) => n.toLocaleString('ru-RU') + ' ₽';

document.addEventListener('DOMContentLoaded', () => {
  const y = $('#year'); if (y) y.textContent = new Date().getFullYear();
  initHeader();
  renderProgram();
  initReveal();
  initDocs();
  initCheckout();
  initAmulet();
  initCookie();
});

/* --- шапка и мобильное меню --- */
function initHeader() {
  const header = $('.header'), burger = $('#burger'), nav = $('#nav');
  // Фон шапки после начала прокрутки: наблюдаем за «маячком» вверху страницы, без scroll-listener
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:24px;pointer-events:none';
  document.body.prepend(probe);
  new IntersectionObserver(([en]) => header.classList.toggle('is-scrolled', !en.isIntersecting)).observe(probe);
  const close = () => { nav.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); };
  burger.addEventListener('click', () => {
    const open = !nav.classList.contains('is-open');
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
  });
  $$('a', nav).forEach((a) => a.addEventListener('click', close));
}

/* --- аккордеон программы --- */
function renderProgram() {
  const root = $('#modules');
  if (!root) return;
  root.innerHTML = PROGRAM.map((m, i) => `
    <article class="module${i === 0 ? ' is-open' : ''}" id="module-${i + 1}">
      <button class="module__head" type="button" aria-expanded="${i === 0}" aria-controls="module-body-${i + 1}">
        <span class="module__num">${m.n}</span>
        <span>
          <span class="module__week">${i + 1} модуль · ${i + 1} неделя</span>
          <span class="module__name">${esc(m.title)}. <span class="module__stage">${esc(m.stage)}.</span></span>
        </span>
        <span class="module__count">${m.lessons.length} уроков</span>
        <span class="module__icon" aria-hidden="true"></span>
      </button>
      <div class="module__body" id="module-body-${i + 1}" role="region">
        <div class="module__inner">
          <ol class="lessons">
            ${m.lessons.map((l, j) => `<li class="lesson"><span class="lesson__n">Урок №${j + 1}</span><span class="lesson__t">${esc(l)}</span></li>`).join('')}
          </ol>
        </div>
      </div>
    </article>`).join('');

  const toggle = (mod, force) => {
    const open = force ?? !mod.classList.contains('is-open');
    mod.classList.toggle('is-open', open);
    $('.module__head', mod).setAttribute('aria-expanded', String(open));
  };
  $$('.module__head', root).forEach((btn) => btn.addEventListener('click', () => toggle(btn.parentElement)));

  // Клик по грани в hero (или ссылка #module-N) — раскрыть нужный модуль
  const openFromHash = (hash) => {
    const mod = hash && hash.startsWith('#module-') ? $(hash) : null;
    if (mod) { toggle(mod, true); setTimeout(() => mod.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); }
  };
  $$('a[href^="#module-"]').forEach((a) => a.addEventListener('click', (e) => {
    const hash = a.getAttribute('href'); // у SVG-ссылок амулета нет свойства .hash
    e.preventDefault(); history.replaceState(null, '', hash); openFromHash(hash);
  }));
  openFromHash(location.hash);
}

/* --- появление при прокрутке --- */
function initReveal() {
  const els = $$('.reveal');
  if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('is-visible')); return; }
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
  }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  els.forEach((e) => io.observe(e));
}

/* --- модальные окна (общие) --- */
let lastFocus = null;
function openModal(m) {
  lastFocus = document.activeElement;
  m.hidden = false;
  document.body.classList.add('no-scroll');
  const f = $('input, button, [tabindex]:not([tabindex="-1"])', $('.modal__box', m));
  if (f) f.focus({ preventScroll: true });
}
function closeModal(m) {
  m.hidden = true;
  if (!$$('.modal').some((x) => !x.hidden)) document.body.classList.remove('no-scroll');
  if (lastFocus) lastFocus.focus({ preventScroll: true });
}
document.addEventListener('click', (e) => {
  const c = e.target.closest('[data-close]');
  if (c) closeModal(c.closest('.modal'));
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const open = $$('.modal').filter((m) => !m.hidden).pop();
  if (open) closeModal(open);
});

/* --- документы --- */
function initDocs() {
  const modal = $('#docmodal'), frame = $('#doc-frame'), openLink = $('#doc-open'), title = $('#doc-title');
  const show = (key) => {
    const d = DOCS[key]; if (!d) return;
    frame.src = d.embed; frame.title = d.title; title.textContent = d.title;
    openLink.href = d.url;
    $$('[data-tab]', modal).forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === key)));
    const sel = $(`[data-tab="${key}"]`, modal);
    if (sel) requestAnimationFrame(() => sel.scrollIntoView({ block: 'nearest', inline: 'center' }));
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-doc]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; // новая вкладка — по желанию пользователя
    e.preventDefault();
    show(a.dataset.doc);
    openModal(modal);
  });
  $$('[data-tab]', modal).forEach((t) => t.addEventListener('click', () => show(t.dataset.tab)));
}

/* --- оформление заказа --- */
function initCheckout() {
  const modal = $('#checkout'), form = $('#checkout-form'), done = $('#checkout-done');
  const err = $('#checkout-error'), submit = $('#checkout-submit');
  let current = null;

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-buy]');
    if (!b) return;
    const t = TARIFFS[b.dataset.buy]; if (!t) return;
    current = b.dataset.buy;
    $('#checkout-title').textContent = t.name;
    $('#checkout-desc').textContent = t.desc;
    $('#checkout-price').textContent = rub(t.price);
    submit.textContent = ROBOKASSA_CONFIG.enabled ? `Оплатить ${rub(t.price)}` : 'Отправить заявку';
    form.hidden = false; done.hidden = true; err.textContent = '';
    $$('.is-invalid', form).forEach((x) => x.classList.remove('is-invalid'));
    openModal(modal);
  });

  form.addEventListener('input', (e) => {
    e.target.classList.remove('is-invalid');
    const c = e.target.closest('.check'); if (c) c.classList.remove('is-invalid');
    err.textContent = '';
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.textContent = '';
    const data = {
      tariff: current,
      name: form.elements.name.value.trim(),
      email: form.elements.email.value.trim(),
      phone: form.elements.phone.value.trim(),
      agree: form.elements.agree.checked
    };
    // валидация
    const bad = [];
    const nameOk = data.name.length >= 2;
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email);
    if (!nameOk) bad.push('имя');
    if (!emailOk) bad.push('e-mail');
    form.elements.name.classList.toggle('is-invalid', !nameOk);
    form.elements.email.classList.toggle('is-invalid', !emailOk);
    form.elements.agree.closest('.check').classList.toggle('is-invalid', !data.agree);
    if (bad.length) { err.textContent = 'Проверьте поле: ' + bad.join(', ') + '.'; return; }
    if (!data.agree) { err.textContent = 'Нужно принять условия оферты и политики обработки персональных данных.'; return; }

    const t = TARIFFS[current];
    if (!ROBOKASSA_CONFIG.enabled) return showRequestDone(data, t);

    submit.disabled = true; submit.textContent = 'Переходим к оплате…';
    try {
      const res = await fetch(ROBOKASSA_CONFIG.signEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tariff: data.tariff, name: data.name, email: data.email, phone: data.phone })
      });
      if (res.status === 503) { submit.disabled = false; return showRequestDone(data, t); } // пароли ещё не вписаны — режим заявки
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json(); // { action, fields: { MerchantLogin, OutSum, InvId, Description, SignatureValue, Receipt, Email, IsTest, Culture, Shp_... } }
      redirectToRobokassa(json.action || ROBOKASSA_CONFIG.paymentUrl, json.fields);
    } catch (ex) {
      console.error(ex);
      err.textContent = 'Не удалось перейти к оплате. Попробуйте ещё раз или напишите нам: ' + ROBOKASSA_CONFIG.supportEmail;
      submit.disabled = false; submit.textContent = `Оплатить ${rub(t.price)}`;
    }
  });

  function showRequestDone(data, t) {
    form.hidden = true; done.hidden = false;
    $('#checkout-done-text').textContent =
      `Вы выбрали: ${t.name} — ${rub(t.price)}. Онлайн-оплата сейчас подключается. Отправьте заявку письмом — мы ответим в течение 1 рабочего дня и пришлём ссылку на оплату.`;
    const body = `Здравствуйте! Хочу оформить: ${t.name} (${rub(t.price)}).\nИмя: ${data.name}\nE-mail: ${data.email}\nКонтакт: ${data.phone || '—'}\nС офертой и политикой ПДн согласен(на).`;
    $('#checkout-mail').href = `mailto:${ROBOKASSA_CONFIG.supportEmail}?subject=${encodeURIComponent('Заявка: ' + t.name)}&body=${encodeURIComponent(body)}`;
  }
}

/* Отправка POST-формы на страницу оплаты Robokassa */
function redirectToRobokassa(action, fields) {
  const f = document.createElement('form');
  f.method = 'POST'; f.action = action; f.acceptCharset = 'utf-8'; f.style.display = 'none';
  Object.entries(fields || {}).forEach(([k, v]) => {
    const i = document.createElement('input'); i.type = 'hidden'; i.name = k; i.value = v; f.appendChild(i);
  });
  document.body.appendChild(f);
  f.submit();
}

/* --- амулет: подпись грани при наведении / фокусе --- */
function initAmulet() {
  const num = $('#amulet-num'), name = $('#amulet-name');
  if (!num) return;
  const def = [num.textContent, name.textContent];
  $$('.amulet__facet').forEach((f) => {
    const on = () => { num.textContent = f.dataset.num; name.textContent = f.dataset.name; };
    const off = () => { [num.textContent, name.textContent] = def; };
    f.addEventListener('mouseenter', on); f.addEventListener('focus', on);
    f.addEventListener('mouseleave', off); f.addEventListener('blur', off);
  });
}

/* --- уведомление о cookie: показываем, пока посетитель не нажал «Принять» --- */
function initCookie() {
  const box = $('#cookie'), KEY = 'cookie-consent-v1';
  if (!box) return;
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* приватный режим */ }
  if (saved) return;
  box.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('is-shown')));
  $('#cookie-accept').addEventListener('click', () => {
    try { localStorage.setItem(KEY, new Date().toISOString()); } catch (e) { /* ничего */ }
    box.classList.remove('is-shown');
    setTimeout(() => { box.hidden = true; }, 400);
  });
}
