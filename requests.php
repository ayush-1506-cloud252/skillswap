<?php
// requests.php - swap requests
//  GET  ?box=received | sent          -> list
//  POST action=send    (to_user, offer_skill, want_skill, message)
//  POST action=respond (id, status=accepted|declined)
//  POST action=cancel  (id)
require 'db.php';
$uid = need_login();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  $sent = ($_GET['box'] ?? 'received') === 'sent';
  $sql = $sent
    ? 'SELECT r.*, u.name AS other_name, u.photo AS other_photo FROM swap_requests r JOIN users u ON u.id = r.to_user   WHERE r.from_user = ? ORDER BY r.id DESC'
    : 'SELECT r.*, u.name AS other_name, u.photo AS other_photo FROM swap_requests r JOIN users u ON u.id = r.from_user WHERE r.to_user   = ? ORDER BY r.id DESC';
  $st = $pdo->prepare($sql); $st->execute([$uid]);
  out(['ok' => true, 'requests' => $st->fetchAll()]);
}

post_only();
$action = $_POST['action'] ?? '';

if ($action === 'send') {
  $to = (int)($_POST['to_user'] ?? 0);
  $offer = clean($_POST['offer_skill'] ?? ''); $want = clean($_POST['want_skill'] ?? '');
  if ($to === $uid || !$to)        out(['ok'=>false,'error'=>'Invalid user'], 422);
  if ($offer === '' || $want === '') out(['ok'=>false,'error'=>'Choose both skills'], 422);
  $c = $pdo->prepare('SELECT id FROM users WHERE id = ?'); $c->execute([$to]);
  if (!$c->fetch()) out(['ok'=>false,'error'=>'User not found'], 404);
  $d = $pdo->prepare("SELECT id FROM swap_requests WHERE from_user=? AND to_user=? AND status IN ('pending','accepted')");
  $d->execute([$uid, $to]);
  if ($d->fetch()) out(['ok'=>false,'error'=>'You already sent a request to this person'], 409);
  $pdo->prepare('INSERT INTO swap_requests (from_user,to_user,offer_skill,want_skill,message) VALUES (?,?,?,?,?)')
      ->execute([$uid, $to, $offer, $want, mb_substr(clean($_POST['message'] ?? ''), 0, 500)]);
  out(['ok' => true]);
}

if ($action === 'respond') {
  $status = $_POST['status'] ?? '';
  if (!in_array($status, ['accepted','declined'], true)) out(['ok'=>false,'error'=>'Bad status'], 422);
  $st = $pdo->prepare("UPDATE swap_requests SET status=? WHERE id=? AND to_user=? AND status='pending'");
  $st->execute([$status, (int)($_POST['id'] ?? 0), $uid]);
  out(['ok' => $st->rowCount() > 0]);
}

if ($action === 'cancel') {
  $st = $pdo->prepare("UPDATE swap_requests SET status='cancelled' WHERE id=? AND from_user=? AND status='pending'");
  $st->execute([(int)($_POST['id'] ?? 0), $uid]);
  out(['ok' => $st->rowCount() > 0]);
}
out(['ok'=>false,'error'=>'Unknown action'], 400);
