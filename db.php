<?php
// db.php - every API file loads this first. It connects to MySQL and holds helper functions.
session_start();
header('Content-Type: application/json; charset=utf-8');

$DB_HOST = 'localhost';
$DB_NAME = 'skillswap';
$DB_USER = 'root';      // XAMPP default
$DB_PASS = '';          // XAMPP default is empty

try {
  $pdo = new PDO("mysql:host=$DB_HOST;dbname=$DB_NAME;charset=utf8mb4", $DB_USER, $DB_PASS, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
  ]);
} catch (PDOException $e) {
  out(['ok' => false, 'error' => 'Database connection failed'], 500);
}

// Send JSON back to the browser and stop
function out($data, $code = 200) { http_response_code($code); echo json_encode($data); exit; }
// Stop if the visitor is not logged in; otherwise return their user id
function need_login() {
  if (empty($_SESSION['uid'])) out(['ok' => false, 'error' => 'Please log in'], 401);
  return (int)$_SESSION['uid'];
}
function clean($s) { return trim(strip_tags($s ?? '')); }
function post_only() { if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(['ok' => false, 'error' => 'POST only'], 405); }

const IMG = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
const DOC = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'application/pdf' => 'pdf'];

// Safely save an uploaded file (type + size checked, random file name). Returns the saved path or null.
function save_upload($key, $folder, $allowed) {
  if (empty($_FILES[$key]) || $_FILES[$key]['error'] === UPLOAD_ERR_NO_FILE) return null;
  $f = $_FILES[$key];
  if ($f['error'] !== UPLOAD_ERR_OK || $f['size'] > 2 * 1024 * 1024) out(['ok' => false, 'error' => "File '$key' is too big (max 2 MB)"], 422);
  $mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']);
  if (!isset($allowed[$mime])) out(['ok' => false, 'error' => "File '$key' has a wrong type"], 422);
  $dir = __DIR__ . "/../uploads/$folder";
  if (!is_dir($dir)) mkdir($dir, 0755, true);
  $name = bin2hex(random_bytes(12)) . '.' . $allowed[$mime];
  move_uploaded_file($f['tmp_name'], "$dir/$name");
  return "uploads/$folder/$name";
}
