<?php
/* =========================================================
   ResultURL — уведомление Robokassa об успешной оплате.
   Укажите в ЛК Robokassa: https://ВАШ_ДОМЕН/robokassa/result.php (метод POST)
   Проверка: MD5(OutSum:InvId:Password2:Shp_tariff=...) == SignatureValue
   Ответ при успехе: OK{InvId}
   ========================================================= */
$cfg = require __DIR__ . '/config.php';
if (!empty($cfg['is_test'])) { $cfg['password1'] = $cfg['test_password1']; $cfg['password2'] = $cfg['test_password2']; }
$r = $_POST ?: $_GET;

$outSum = $r['OutSum'] ?? '';
$invId  = $r['InvId'] ?? '';
$sig    = strtoupper($r['SignatureValue'] ?? '');

$shp = [];
foreach ($r as $k => $v) if (stripos($k, 'Shp_') === 0) $shp[$k] = $v;
ksort($shp);
$shpStr = '';
foreach ($shp as $k => $v) $shpStr .= ":$k=$v";

$my = strtoupper(md5("$outSum:$invId:{$cfg['password2']}$shpStr"));

if (!$cfg['password2'] || !hash_equals($my, $sig)) {
    http_response_code(400);
    echo 'bad sign';
    exit;
}

if (!is_dir($cfg['orders_dir'])) @mkdir($cfg['orders_dir'], 0750, true);
@file_put_contents($cfg['orders_dir'] . '/payments.log',
    json_encode(['ts' => date('c'), 'inv' => $invId, 'sum' => $outSum, 'shp' => $shp,
                 'email' => $r['EMail'] ?? '', 'status' => 'paid'], JSON_UNESCAPED_UNICODE) . "\n",
    FILE_APPEND | LOCK_EX);

// Уведомление владельцу (если на хостинге работает mail())
if (!empty($cfg['notify_email'])) {
    @mail($cfg['notify_email'], "Оплата заказа №$invId",
        "Оплачен заказ №$invId на сумму $outSum руб.\nТариф: " . ($shp['Shp_tariff'] ?? '-') .
        "\nE-mail покупателя: " . ($r['EMail'] ?? '-') . "\n\nВыдайте доступ в течение 24 часов.",
        "Content-Type: text/plain; charset=utf-8");
}
// TODO: здесь можно автоматически отправлять покупателю письмо с доступом.

echo "OK$invId";
