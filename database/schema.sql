-- =====================================================================
-- Smart Attendance System - database schema
-- Works on MySQL 8.x (and MariaDB 10.5+).
--
-- Run it with:   cd backend && npm run db:setup
-- or in MySQL Workbench: File > Open SQL Script > run all.
--
-- NOTE: this file contains NO user accounts and NO passwords.
-- Create the first admin with:  npm run db:seed
-- =====================================================================

CREATE DATABASE IF NOT EXISTS attendance_system
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE attendance_system;

-- ---------- users (everybody who can log in) ----------
CREATE TABLE IF NOT EXISTS users (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name        VARCHAR(100) NOT NULL,
  email       VARCHAR(150) NOT NULL,
  password    VARCHAR(255) NOT NULL,              -- bcrypt hash, never plain text
  role        ENUM('admin','faculty','student') NOT NULL,
  is_active   TINYINT(1) NOT NULL DEFAULT 1,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB;

-- ---------- students ----------
CREATE TABLE IF NOT EXISTS students (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED NOT NULL,
  roll_no     VARCHAR(30)  NOT NULL,
  department  VARCHAR(80)  NOT NULL,
  semester    TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_students_user (user_id),
  UNIQUE KEY uq_students_roll_no (roll_no),
  CONSTRAINT fk_students_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------- faculty ----------
CREATE TABLE IF NOT EXISTS faculty (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id      INT UNSIGNED NOT NULL,
  employee_id  VARCHAR(30)  NOT NULL,
  department   VARCHAR(80)  NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_faculty_user (user_id),
  UNIQUE KEY uq_faculty_employee_id (employee_id),
  CONSTRAINT fk_faculty_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------- subjects (each can be taught by one faculty member) ----------
CREATE TABLE IF NOT EXISTS subjects (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code        VARCHAR(20)  NOT NULL,
  name        VARCHAR(120) NOT NULL,
  department  VARCHAR(80)  NOT NULL,
  semester    TINYINT UNSIGNED NOT NULL,
  faculty_id  INT UNSIGNED NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_subjects_code (code),
  CONSTRAINT fk_subjects_faculty FOREIGN KEY (faculty_id) REFERENCES faculty(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------- which students attend which subject ----------
-- Filled automatically from the student's department + semester.
CREATE TABLE IF NOT EXISTS enrollments (
  subject_id  INT UNSIGNED NOT NULL,
  student_id  INT UNSIGNED NOT NULL,
  PRIMARY KEY (subject_id, student_id),
  CONSTRAINT fk_enr_subject FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  CONSTRAINT fk_enr_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------- labs ----------
CREATE TABLE IF NOT EXISTS labs (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name        VARCHAR(100) NOT NULL,
  code        VARCHAR(30)  NOT NULL,              -- used in the fixed lab-door QR
  location    VARCHAR(150) NULL,
  capacity    SMALLINT UNSIGNED NOT NULL DEFAULT 30,
  is_active   TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE KEY uq_labs_code (code)
) ENGINE=InnoDB;

-- ---------- lab sessions (one class held in one lab) ----------
CREATE TABLE IF NOT EXISTS lab_sessions (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  subject_id  INT UNSIGNED NOT NULL,
  lab_id      INT UNSIGNED NOT NULL,
  faculty_id  INT UNSIGNED NOT NULL,
  start_time  DATETIME NOT NULL,                  -- stored in UTC
  end_time    DATETIME NULL,
  status      ENUM('active','ended') NOT NULL DEFAULT 'active',
  qr_secret   CHAR(64) NOT NULL,                  -- secret used to build the rotating QR token
  -- Database-level guarantee: a lab can have only ONE active session at a time.
  active_lab_id INT UNSIGNED GENERATED ALWAYS AS (IF(status = 'active', lab_id, NULL)) STORED,
  PRIMARY KEY (id),
  UNIQUE KEY uq_one_active_session_per_lab (active_lab_id),
  KEY idx_sessions_subject (subject_id),
  KEY idx_sessions_faculty (faculty_id),
  KEY idx_sessions_status (status),
  CONSTRAINT fk_sessions_subject FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE RESTRICT,
  CONSTRAINT fk_sessions_lab     FOREIGN KEY (lab_id)     REFERENCES labs(id)     ON DELETE RESTRICT,
  CONSTRAINT fk_sessions_faculty FOREIGN KEY (faculty_id) REFERENCES faculty(id)  ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ---------- attendance records ----------
CREATE TABLE IF NOT EXISTS attendance (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  session_id  INT UNSIGNED NOT NULL,
  student_id  INT UNSIGNED NOT NULL,
  status      ENUM('present','late','absent') NOT NULL,
  method      ENUM('qr','manual','csv') NOT NULL,
  marked_at   DATETIME NOT NULL,                  -- stored in UTC
  marked_by   INT UNSIGNED NULL,                  -- user who marked it (the student for QR scans)
  PRIMARY KEY (id),
  UNIQUE KEY uq_attendance_session_student (session_id, student_id),
  KEY idx_attendance_student (student_id),
  CONSTRAINT fk_att_session FOREIGN KEY (session_id) REFERENCES lab_sessions(id) ON DELETE CASCADE,
  CONSTRAINT fk_att_student FOREIGN KEY (student_id) REFERENCES students(id)     ON DELETE CASCADE,
  CONSTRAINT fk_att_marked_by FOREIGN KEY (marked_by) REFERENCES users(id)       ON DELETE SET NULL
) ENGINE=InnoDB;
