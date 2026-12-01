<?php
// users.php - Explore page: list other users, optional search (?q=) and skill filter (?skill=)
require 'db.php';
$uid = need_login();
$q = clean($_GET['q'] ?? ''); $skill = clean($_GET['skill'] ?? '');

$st = $pdo->prepare("SELECT u.id,u.name,u.city,u.bio,u.photo,
      COALESCE(ROUND(AVG(r.rating),1),0) AS rating, COUNT(r.id) AS reviews
    FROM users u LEFT JOIN reviews r ON r.reviewee_id = u.id
    WHERE u.id <> ?
      AND (? = '' OR EXISTS (SELECT 1 FROM skills s WHERE s.user_id = u.id AND s.name = ?))
      AND (? = '' OR u.name LIKE ? OR u.city LIKE ?
           OR EXISTS (SELECT 1 FROM skills s2 WHERE s2.user_id = u.id AND s2.name LIKE ?))
    GROUP BY u.id ORDER BY rating DESC, u.id DESC LIMIT 60");
$like = "%$q%";
$st->execute([$uid, $skill, $skill, $q, $like, $like, $like]);
$list = $st->fetchAll();

// attach each person's skills
foreach ($list as &$p) {
  $s = $pdo->prepare('SELECT name,level FROM skills WHERE user_id = ?');
  $s->execute([$p['id']]);
  $p['skills'] = $s->fetchAll();
}
out(['ok' => true, 'users' => $list]);
