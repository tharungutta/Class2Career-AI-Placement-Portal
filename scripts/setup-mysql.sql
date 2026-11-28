-- Run as MySQL root / admin user on Windows 11 or Docker MySQL 8.0+
CREATE DATABASE IF NOT EXISTS placement_path
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'placement_user'@'localhost' IDENTIFIED BY 'PlacementPath!2026';
CREATE USER IF NOT EXISTS 'placement_user'@'127.0.0.1' IDENTIFIED BY 'PlacementPath!2026';

GRANT ALL PRIVILEGES ON placement_path.* TO 'placement_user'@'localhost';
GRANT ALL PRIVILEGES ON placement_path.* TO 'placement_user'@'127.0.0.1';
FLUSH PRIVILEGES;
