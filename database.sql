-- SkillSwap database. Import this file in phpMyAdmin (Import tab).
CREATE DATABASE IF NOT EXISTS skillswap CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE skillswap;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,          -- never store the real password
  photo VARCHAR(255) NULL,
  city VARCHAR(80) NULL,
  bio TEXT NULL,
  class10_school VARCHAR(150), class10_board VARCHAR(40), class10_year SMALLINT, class10_marks DECIMAL(5,2), class10_file VARCHAR(255),
  class12_school VARCHAR(150), class12_stream VARCHAR(40), class12_year SMALLINT, class12_marks DECIMAL(5,2), class12_file VARCHAR(255),
  credits INT NOT NULL DEFAULT 3,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE skills (                           -- skills a user can teach
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  name VARCHAR(80) NOT NULL,
  level VARCHAR(20) NOT NULL,
  description VARCHAR(255) NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE experience (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  title VARCHAR(100), organisation VARCHAR(120), duration VARCHAR(60), description VARCHAR(255),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE swap_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  from_user INT NOT NULL,
  to_user INT NOT NULL,
  offer_skill VARCHAR(80) NOT NULL,             -- what the sender teaches
  want_skill VARCHAR(80) NOT NULL,              -- what the sender wants to learn
  message VARCHAR(500) NULL,
  status ENUM('pending','accepted','declined','cancelled') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (from_user) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (to_user) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE sessions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  host_user INT NOT NULL,
  partner_user INT NOT NULL,
  topic VARCHAR(120) NOT NULL,
  session_date DATE NOT NULL,
  session_time TIME NOT NULL,
  mode ENUM('online','offline') NOT NULL DEFAULT 'online',
  place VARCHAR(200) NULL,                      -- meeting link or address
  status ENUM('upcoming','done','cancelled') NOT NULL DEFAULT 'upcoming',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (host_user) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (partner_user) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  session_id INT NOT NULL,
  reviewer_id INT NOT NULL,
  reviewee_id INT NOT NULL,
  rating TINYINT NOT NULL,
  comment VARCHAR(300) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY one_review (session_id, reviewer_id),
  FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewer_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewee_id) REFERENCES users(id) ON DELETE CASCADE
);
