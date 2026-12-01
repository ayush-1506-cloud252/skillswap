<?php
// sessions.php - learning sessions
//  GET                                     -> my sessions
//  POST action=create   (partner_id, topic, date, time, mode, place)
//  POST action=complete (id)   mark as done (+1 credit for both people)
//  POST action=cancel   (id)
//  POST action=rate     (session_id, rating 1-5, comment)
require 'db.php';
$uid = need_login();

// Is this session mine? Returns the row or stops.
function my_session($pdo, $id, $uid) {
  $st = $pdo->prepare('SELECT * FROM sessions WHERE id = ? AND (host_user = ? OR partner_user = ?)');
  $st->execute([$id, $uid, $uid]);
  $s = $st->fetch();
  if (!$s) out(['ok'=>false,'error'=>'Session not found'], 404);
  return $s;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  $st = $pdo->prepare("SELECT s.*, u.name AS partner_name, u.photo AS partner_photo,
        (SELECT rating FROM reviews r WHERE r.session_id = s.id AND r.reviewer_id = :me) AS my_rating
      FROM sessions s
      JOIN users u ON u.id = IF(s.host_user = :me2, s.partner_user, s.host_user)
      WHERE s.host_user = :me3 OR s.partner_user = :me4
      ORDER BY s.session_date, s.session_time");
  $st->execute([':me'=>$uid, ':me2'=>$uid, ':me3'=>$uid, ':me4'=>$uid]);
  out(['ok' => true, 'sessions' => $st->fetchAll()]);
}

post_only();
$action = $_POST['action'] ?? '';

if ($action === 'create') {
  $partner = (int)($_POST['partner_id'] ?? 0);
  $topic = clean($_POST['topic'] ?? ''); $date = $_POST['date'] ?? ''; $time = $_POST['time'] ?? '';
  $mode = ($_POST['mode'] ?? 'online') === 'offline' ? 'offline' : 'online';
  if ($topic === '' || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) || !preg_match('/^\d{2}:\d{2}/', $time)) out(['ok'=>false,'error'=>'Fill topic, date and time'], 422);
  if ($date < date('Y-m-d')) out(['ok'=>false,'error'=>'Pick today or a future date'], 422);
  // You can only schedule with someone whose request was accepted
  $c = $pdo->prepare("SELECT id FROM swap_requests WHERE status='accepted' AND ((from_user=? AND to_user=?) OR (from_user=? AND to_user=?))");
  $c->execute([$uid, $partner, $partner, $uid]);
  if (!$c->fetch()) out(['ok'=>false,'error'=>'You need an accepted swap request with this person first'], 403);
  $pdo->prepare('INSERT INTO sessions (host_user,partner_user,topic,session_date,session_time,mode,place) VALUES (?,?,?,?,?,?,?)')
      ->execute([$uid, $partner, $topic, $date, $time, $mode, clean($_POST['place'] ?? '')]);
  out(['ok' => true]);
}

if ($action === 'complete') {
  $s = my_session($pdo, (int)($_POST['id'] ?? 0), $uid);
  if ($s['status'] !== 'upcoming') out(['ok'=>false,'error'=>'Already closed'], 409);
  $pdo->prepare("UPDATE sessions SET status='done' WHERE id=?")->execute([$s['id']]);
  $pdo->prepare('UPDATE users SET credits = credits + 1 WHERE id IN (?, ?)')->execute([$s['host_user'], $s['partner_user']]);
  out(['ok' => true]);
}

if ($action === 'cancel') {
  $s = my_session($pdo, (int)($_POST['id'] ?? 0), $uid);
  $pdo->prepare("UPDATE sessions SET status='cancelled' WHERE id=? AND status='upcoming'")->execute([$s['id']]);
  out(['ok' => true]);
}

if ($action === 'rate') {
  $s = my_session($pdo, (int)($_POST['session_id'] ?? 0), $uid);
  $rating = (int)($_POST['rating'] ?? 0);
  if ($s['status'] !== 'done') out(['ok'=>false,'error'=>'You can rate only finished sessions'], 422);
  if ($rating < 1 || $rating > 5) out(['ok'=>false,'error'=>'Rating must be 1 to 5'], 422);
  $other = $s['host_user'] == $uid ? $s['partner_user'] : $s['host_user'];
  try {
    $pdo->prepare('INSERT INTO reviews (session_id,reviewer_id,reviewee_id,rating,comment) VALUES (?,?,?,?,?)')
        ->execute([$s['id'], $uid, $other, $rating, mb_substr(clean($_POST['comment'] ?? ''), 0, 300)]);
  } catch (PDOException $e) { out(['ok'=>false,'error'=>'You already rated this session'], 409); }
  out(['ok' => true]);
}
out(['ok'=>false,'error'=>'Unknown action'], 400);
