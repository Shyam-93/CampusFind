-- CampusFind Lost & Found Portal - MySQL 8+ Schema
-- Character set: utf8mb4 for full Unicode support (INR symbol, CO2 subscripts, etc.)

CREATE DATABASE IF NOT EXISTS campus_find
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE campus_find;

-- Note: Legacy SQLite `users_old` table is intentionally excluded.

CREATE TABLE IF NOT EXISTS users (
  email VARCHAR(255) PRIMARY KEY,
  usn VARCHAR(32) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  role ENUM('student', 'staff', 'security', 'admin') NOT NULL DEFAULT 'student',
  department VARCHAR(120),
  phone VARCHAR(32),
  password_hash VARCHAR(255) NOT NULL,
  salt VARCHAR(128) NOT NULL,
  avatar_initials VARCHAR(8),
  items_reported_count INT NOT NULL DEFAULT 0,
  items_recovered_count INT NOT NULL DEFAULT 0,
  sustainability_points INT NOT NULL DEFAULT 50,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS items (
  id VARCHAR(32) PRIMARY KEY,
  type ENUM('lost', 'found') NOT NULL,
  title VARCHAR(200) NOT NULL,
  category VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  location VARCHAR(200) NOT NULL,
  location_detail VARCHAR(200),
  date_occurred VARCHAR(32) NOT NULL,
  time_occurred VARCHAR(16),
  custody_location VARCHAR(200),
  image_url TEXT,
  contact_name VARCHAR(120) NOT NULL,
  contact_email VARCHAR(255) NOT NULL,
  contact_phone VARCHAR(32),
  contact_usn VARCHAR(32),
  is_phone_private TINYINT(1) NOT NULL DEFAULT 0,
  reward VARCHAR(200),
  secret_verification_hint TEXT,
  status ENUM('active', 'claimed', 'returned', 'cancelled') NOT NULL DEFAULT 'active',
  reported_by_email VARCHAR(255),
  reported_by_name VARCHAR(120),
  reported_by_role VARCHAR(32),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  returned_at DATETIME NULL,
  estimated_value_inr DECIMAL(10,2) NOT NULL DEFAULT 850.00,
  kg_co2_saved DECIMAL(8,2) NOT NULL DEFAULT 6.50,
  INDEX idx_items_status_type (status, type),
  INDEX idx_items_reported_by (reported_by_email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS claims (
  id VARCHAR(32) PRIMARY KEY,
  item_id VARCHAR(32) NOT NULL,
  claimant_name VARCHAR(120) NOT NULL,
  claimant_email VARCHAR(255) NOT NULL,
  claimant_phone VARCHAR(32),
  claimant_usn VARCHAR(32) NOT NULL,
  claimant_role ENUM('student', 'staff', 'security', 'admin') NOT NULL DEFAULT 'student',
  proof_details TEXT NOT NULL,
  verification_answer TEXT,
  proof_image_url TEXT,
  status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at DATETIME NULL,
  reviewer_email VARCHAR(255),
  reviewer_notes TEXT,
  CONSTRAINT fk_claims_item
    FOREIGN KEY (item_id) REFERENCES items(id)
    ON DELETE CASCADE,
  INDEX idx_claims_item_status (item_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS activity_log (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  item_id VARCHAR(32),
  action_type VARCHAR(64) NOT NULL,
  description TEXT NOT NULL,
  performed_by VARCHAR(255) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_activity_item (item_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
