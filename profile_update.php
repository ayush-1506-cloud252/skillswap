<?php
// profile_update.php - edit name, city, bio and photo
require 'db.php';
post_only();
$uid = need_login();

$name = clean($_POST['name'] ?? '');
if (mb_strlen($name) < 2) out(['ok'=>false,'error'=>'Please enter your name'], 422);

$photo = save_upload('photo', 'profile', IMG);   // null if no new photo
$sql = 'UPDATE users SET name=?, city=?, bio=?' . ($photo ? ', photo=?' : '') . ' WHERE id=?';
$args = [$name, clean($_POST['city'] ?? ''), clean($_POST['bio'] ?? '')];
if ($photo) $args[] = $photo;
$args[] = $uid;
$pdo->prepare($sql)->execute($args);
out(['ok' => true]);
