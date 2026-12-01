<?php
// login.php - checks email + password and starts a session
require 'db.php';
post_only();

$email = strtolower(trim($_POST['email'] ?? ''));
$pass  = $_POST['password'] ?? '';

$st = $pdo->prepare('SELECT id, name, password_hash FROM users WHERE email = ?');
$st->execute([$email]);
$u = $st->fetch();

if (!$u || !password_verify($pass, $u['password_hash'])) out(['ok'=>false,'error'=>'Wrong email or password'], 401);

session_regenerate_id(true);
$_SESSION['uid'] = (int)$u['id'];
out(['ok' => true, 'name' => $u['name']]);
