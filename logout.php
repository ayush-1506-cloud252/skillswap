<?php
// logout.php - ends the session
require 'db.php';
$_SESSION = [];
session_destroy();
out(['ok' => true]);
