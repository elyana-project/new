<?php
/* =========================================================
   POST /robokassa/sign.php  (JSON: tariff, name, email, phone)
   Возвращает поля формы для перехода на оплату Robokassa:
   { action, fields: { MerchantLogin, OutSum, InvId, Description,
     SignatureValue, Receipt, Email, Culture, IsTest, Shp_tariff } }
   Подпись: MD5(MerchantLogin:OutSum:InvId:Receipt:Password1:Shp_tariff=...)
   ========================================================= */
header('Content-Type: application/json; charset=utf-8');
$cfg = require __DIR__ . '/config.php';
if (!empty($cfg['is_test'])) { $cfg['password1'] = $cfg['test_password1']; $cfg['password2'] = $cfg['test_password2']; }

function fail($code, $msg) { http_response_code($code); echo json_encode(['error' => $msg], JSON_UNESCAPED_UNICODE); exit; }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail(405, 'Method not allowed');
if (!$cfg['merchant_login'] || !$cfg['password1']) fail(503, 'Оплата ещё не настроена');

$in = json_decode(file_get_contents('php://input'), true) ?: [];
$tariff = (string)($in['tariff'] ?? '');
$email  = trim((string)($in['email'] ?? ''));
$name   = trim(mb_substr((string)($in['name'] ?? ''), 0, 80));
$phone  = trim(mb_substr((string)($in['phone'] ?? ''), 0, 60));

if (!isset($cfg['tariffs'][$tariff])) fail(400, 'Неизвестный тариф');
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail(400, 'Некорректный e-mail');

$t      = $cfg['tariffs'][$tariff];
$outSum = number_format($t['price'], 2, '.', '');
// InvId: уникальный номер заказа (целое число). Секунды + случайные цифры.
$invId  = (int)((time() % 10000000) . random_int(10, 99));
$desc   = mb_substr($t['name'], 0, 100);

$receipt = json_encode([
    'sno'   => $cfg['sno'],
    'items' => [[
        'name'           => mb_substr($t['name'], 0, 128),
        'quantity'       => 1,
        'sum'            => (float)$outSum,
        'payment_method' => 'full_prepayment',
        'payment_object' => 'service',
        'tax'            => $cfg['tax'],
    ]],
], JSON_UNESCAPED_UNICODE);
$receiptEnc = urlencode($receipt);

// Пользовательские параметры Shp_ — в подписи по алфавиту
$shp = ['Shp_tariff' => $tariff];
ksort($shp);
$shpStr = '';
foreach ($shp as $k => $v) $shpStr .= ":$k=$v";

$signature = md5("{$cfg['merchant_login']}:$outSum:$invId:$receiptEnc:{$cfg['password1']}$shpStr");

// Журнал заказа
if (!is_dir($cfg['orders_dir'])) @mkdir($cfg['orders_dir'], 0750, true);
@file_put_contents($cfg['orders_dir'] . '/orders.log',
    json_encode(['ts' => date('c'), 'inv' => $invId, 'tariff' => $tariff, 'sum' => $outSum,
                 'name' => $name, 'email' => $email, 'phone' => $phone, 'status' => 'created'],
                JSON_UNESCAPED_UNICODE) . "\n", FILE_APPEND | LOCK_EX);

echo json_encode([
    'action' => $cfg['payment_url'],
    'fields' => array_merge([
        'MerchantLogin'  => $cfg['merchant_login'],
        'OutSum'         => $outSum,
        'InvId'          => $invId,
        'Description'    => $desc,
        'SignatureValue' => $signature,
        'Receipt'        => $receiptEnc,   // в форме — URL-кодированная строка, как в подписи
        'Email'          => $email,
        'Culture'        => $cfg['culture'],
        'IsTest'         => $cfg['is_test'],
    ], $shp),
], JSON_UNESCAPED_UNICODE);
