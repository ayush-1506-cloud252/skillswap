<?php
// signup.php - creates a new account from the sign-up form
require 'db.php';
post_only();

$name  = clean($_POST['name'] ?? '');
$email = strtolower(trim($_POST['email'] ?? ''));
$pass  = $_POST['password'] ?? '';
$m10 = $_POST['marks10'] ?? ''; $m12 = $_POST['marks12'] ?? '';

// 1) Check the data again on the server (never trust the browser alone)
if (mb_strlen($name) < 2)                          out(['ok'=>false,'error'=>'Please enter your name'], 422);
if (!filter_var($email, FILTER_VALIDATE_EMAIL))    out(['ok'=>false,'error'=>'Enter a valid email'], 422);
if (strlen($pass) < 6)                             out(['ok'=>false,'error'=>'Password must be at least 6 characters'], 422);
foreach ([$m10, $m12] as $m) if (!is_numeric($m) || $m < 0 || $m > 100) out(['ok'=>false,'error'=>'Marks must be between 0 and 100'], 422);

$skills = json_decode($_POST['skills'] ?? '[]', true) ?: [];
$exps   = json_decode($_POST['experience'] ?? '[]', true) ?: [];
if (!$skills) out(['ok'=>false,'error'=>'Add at least one skill'], 422);

// 2) Is this email already used?
$st = $pdo->prepare('SELECT id FROM users WHERE email = ?');
$st->execute([$email]);
if ($st->fetch()) out(['ok'=>false,'error'=>'This email is already registered'], 409);

// 3) Save uploaded files
$photo = save_upload('photo',  'profile',    IMG);
$f10   = save_upload('file10', 'marksheets', DOC);
$f12   = save_upload('file12', 'marksheets', DOC);

// 4) Insert everything together (if one step fails, nothing is saved)
try {
  $pdo->beginTransaction();
  $pdo->prepare('INSERT INTO users (name,email,password_hash,photo,
      class10_school,class10_board,class10_year,class10_marks,class10_file,
      class12_school,class12_stream,class12_year,class12_marks,class12_file)
      VALUES (?,?,?,?, ?,?,?,?,?, ?,?,?,?,?)')
    ->execute([$name, $email, password_hash($pass, PASSWORD_DEFAULT), $photo,
      clean($_POST['school10'] ?? ''), clean($_POST['board10'] ?? ''), (int)($_POST['year10'] ?? 0) ?: null, $m10, $f10,
      clean($_POST['school12'] ?? ''), clean($_POST['stream12'] ?? ''), (int)($_POST['year12'] ?? 0) ?: null, $m12, $f12]);
  $uid = (int)$pdo->lastInsertId();

  $s = $pdo->prepare('INSERT INTO skills (user_id,name,level,description) VALUES (?,?,?,?)');
  foreach (array_slice($skills, 0, 20) as $k) $s->execute([$uid, clean($k['name'] ?? ''), clean($k['level'] ?? 'Beginner'), clean($k['description'] ?? '')]);

  $e = $pdo->prepare('INSERT INTO experience (user_id,title,organisation,duration,description) VALUES (?,?,?,?,?)');
  foreach (array_slice($exps, 0, 20) as $x) $e->execute([$uid, clean($x['title'] ?? ''), clean($x['org'] ?? ''), clean($x['duration'] ?? ''), clean($x['description'] ?? '')]);

  $pdo->commit();
} catch (Exception $ex) {
  $pdo->rollBack();
  out(['ok'=>false,'error'=>'Could not create account'], 500);
}

session_regenerate_id(true);   // new session id = safer login
$_SESSION['uid'] = $uid;       // the user is now logged in
out(['ok' => true, 'name' => $name]);
