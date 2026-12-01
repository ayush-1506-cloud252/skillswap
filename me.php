<?php
// me.php - returns the logged-in user's profile (used by dashboard, profile page and navbar)
require 'db.php';
$uid = need_login();

$st = $pdo->prepare('SELECT id,name,email,photo,city,bio,credits,
    class10_school,class10_board,class10_year,class10_marks,
    class12_school,class12_stream,class12_year,class12_marks FROM users WHERE id = ?');
$st->execute([$uid]);
$user = $st->fetch();
if (!$user) out(['ok'=>false,'error'=>'User not found'], 404);

$s = $pdo->prepare('SELECT name,level,description FROM skills WHERE user_id = ?');            $s->execute([$uid]);
$e = $pdo->prepare('SELECT title,organisation,duration,description FROM experience WHERE user_id = ?'); $e->execute([$uid]);
$r = $pdo->prepare('SELECT ROUND(AVG(rating),1) avg, COUNT(*) total FROM reviews WHERE reviewee_id = ?'); $r->execute([$uid]);

out(['ok'=>true, 'user'=>$user, 'skills'=>$s->fetchAll(), 'experience'=>$e->fetchAll(), 'rating'=>$r->fetch()]);
