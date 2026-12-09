-- AIMFORGE MySQL 8+ Relational Database Schema
CREATE DATABASE IF NOT EXISTS aimforge CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE aimforge;

-- 1. users
CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(32) NOT NULL UNIQUE,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  avatar_url VARCHAR(512) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_users_username (username),
  INDEX idx_users_email (email)
) ENGINE=InnoDB;

-- 2. player_settings
CREATE TABLE IF NOT EXISTS player_settings (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL UNIQUE,
  sensitivity_json JSON NOT NULL,
  audio_json JSON NOT NULL,
  graphics_json JSON NOT NULL,
  gameplay_json JSON NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_player_settings_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. crosshair_profiles
CREATE TABLE IF NOT EXISTS crosshair_profiles (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  profile_key VARCHAR(64) NOT NULL,
  name VARCHAR(64) NOT NULL,
  config_json JSON NOT NULL,
  is_active TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_crosshair_user (user_id),
  CONSTRAINT fk_crosshair_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 4. weapon_preferences
CREATE TABLE IF NOT EXISTS weapon_preferences (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL UNIQUE,
  default_weapon VARCHAR(32) NOT NULL DEFAULT 'vandal',
  weapon_stats_json JSON DEFAULT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_weapon_pref_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 5. training_sessions
CREATE TABLE IF NOT EXISTS training_sessions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  mode_id VARCHAR(40) NOT NULL,
  difficulty VARCHAR(24) NOT NULL,
  weapon_id VARCHAR(32) NOT NULL,
  duration_seconds INT NOT NULL,
  settings_json JSON NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sessions_user_time (user_id, created_at),
  INDEX idx_sessions_mode (mode_id),
  CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 6. training_results
CREATE TABLE IF NOT EXISTS training_results (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  session_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  score INT NOT NULL,
  accuracy DECIMAL(5,2) NOT NULL,
  total_shots INT NOT NULL,
  total_hits INT NOT NULL,
  total_misses INT NOT NULL,
  headshots INT NOT NULL DEFAULT 0,
  bodyshots INT NOT NULL DEFAULT 0,
  headshot_percentage DECIMAL(5,2) NOT NULL DEFAULT 0,
  avg_reaction_ms INT NOT NULL DEFAULT 0,
  best_reaction_ms INT NOT NULL DEFAULT 0,
  targets_destroyed INT NOT NULL DEFAULT 0,
  score_per_minute INT NOT NULL DEFAULT 0,
  shots_per_minute INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_results_user_time (user_id, created_at),
  INDEX idx_results_score (score DESC),
  CONSTRAINT fk_results_session FOREIGN KEY (session_id) REFERENCES training_sessions(id) ON DELETE CASCADE,
  CONSTRAINT fk_results_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 7. leaderboard
CREATE TABLE IF NOT EXISTS leaderboard (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  username VARCHAR(32) NOT NULL,
  result_id BIGINT UNSIGNED NOT NULL,
  mode_id VARCHAR(40) NOT NULL,
  difficulty VARCHAR(24) NOT NULL,
  weapon_id VARCHAR(32) NOT NULL,
  score INT NOT NULL,
  accuracy DECIMAL(5,2) NOT NULL,
  avg_reaction_ms INT NOT NULL DEFAULT 0,
  best_reaction_ms INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_lb_filter (mode_id, weapon_id, created_at),
  INDEX idx_lb_score (score DESC),
  INDEX idx_lb_accuracy (accuracy DESC),
  INDEX idx_lb_reaction (avg_reaction_ms ASC),
  CONSTRAINT fk_lb_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_lb_result FOREIGN KEY (result_id) REFERENCES training_results(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 8. saved_configurations
CREATE TABLE IF NOT EXISTS saved_configurations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(64) NOT NULL,
  config_type VARCHAR(32) NOT NULL,
  payload_json JSON NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_saved_configs_user (user_id, config_type),
  CONSTRAINT fk_saved_configs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 9. site_visitors (anonymous IP-hashed lifetime tracking)
CREATE TABLE IF NOT EXISTS site_visitors (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  visitor_key VARCHAR(96) NOT NULL UNIQUE,
  first_seen_at DATETIME NOT NULL,
  last_seen_at DATETIME NOT NULL,
  last_page VARCHAR(128) DEFAULT '/',
  is_playing TINYINT(1) NOT NULL DEFAULT 0,
  current_mode VARCHAR(40) DEFAULT NULL,
  current_weapon VARCHAR(32) DEFAULT NULL,
  total_hits INT UNSIGNED NOT NULL DEFAULT 1,
  total_drills_played INT UNSIGNED NOT NULL DEFAULT 0,
  INDEX idx_visitors_last_seen (last_seen_at)
) ENGINE=InnoDB;

-- 10. daily_visits (daily unique visitors, new vs returning, and drills played)
CREATE TABLE IF NOT EXISTS daily_visits (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  visit_date DATE NOT NULL,
  visitor_key VARCHAR(96) NOT NULL,
  is_new_user TINYINT(1) NOT NULL DEFAULT 0,
  played_today TINYINT(1) NOT NULL DEFAULT 0,
  drills_played_today INT UNSIGNED NOT NULL DEFAULT 0,
  visit_hits INT UNSIGNED NOT NULL DEFAULT 1,
  first_seen_at DATETIME NOT NULL,
  last_seen_at DATETIME NOT NULL,
  UNIQUE KEY uniq_visit_date_visitor (visit_date, visitor_key),
  INDEX idx_daily_visits_date (visit_date)
) ENGINE=InnoDB;
