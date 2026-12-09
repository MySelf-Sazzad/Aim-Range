import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const DB_TYPE = (process.env.DB_TYPE || 'sqlite').toLowerCase();

let sqliteDb = null;
let mysqlPool = null;

function initSqlite() {
  const sqlitePath = path.resolve(
    process.cwd(),
    process.env.SQLITE_PATH || './server/data/aimforge.sqlite'
  );
  fs.mkdirSync(path.dirname(sqlitePath), { recursive: true });
  sqliteDb = new DatabaseSync(sqlitePath);
  sqliteDb.exec('PRAGMA foreign_keys = ON;');

  sqliteDb.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      avatar_url TEXT DEFAULT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS player_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      sensitivity_json TEXT NOT NULL,
      audio_json TEXT NOT NULL,
      graphics_json TEXT NOT NULL,
      gameplay_json TEXT NOT NULL,
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS crosshair_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      profile_key TEXT NOT NULL,
      name TEXT NOT NULL,
      config_json TEXT NOT NULL,
      is_active INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS weapon_preferences (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      default_weapon TEXT NOT NULL DEFAULT 'vandal',
      weapon_stats_json TEXT DEFAULT NULL,
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS training_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      mode_id TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      weapon_id TEXT NOT NULL,
      duration_seconds INTEGER NOT NULL,
      settings_json TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS training_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      score INTEGER NOT NULL,
      accuracy REAL NOT NULL,
      total_shots INTEGER NOT NULL,
      total_hits INTEGER NOT NULL,
      total_misses INTEGER NOT NULL,
      headshots INTEGER NOT NULL DEFAULT 0,
      bodyshots INTEGER NOT NULL DEFAULT 0,
      headshot_percentage REAL NOT NULL DEFAULT 0,
      avg_reaction_ms INTEGER NOT NULL DEFAULT 0,
      best_reaction_ms INTEGER NOT NULL DEFAULT 0,
      targets_destroyed INTEGER NOT NULL DEFAULT 0,
      score_per_minute INTEGER NOT NULL DEFAULT 0,
      shots_per_minute INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (session_id) REFERENCES training_sessions(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS leaderboard (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      username TEXT NOT NULL,
      result_id INTEGER NOT NULL,
      mode_id TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      weapon_id TEXT NOT NULL,
      score INTEGER NOT NULL,
      accuracy REAL NOT NULL,
      avg_reaction_ms INTEGER NOT NULL DEFAULT 0,
      best_reaction_ms INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (result_id) REFERENCES training_results(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS saved_configurations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      config_type TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user_time ON training_sessions(user_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_results_user_time ON training_results(user_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_lb_filter ON leaderboard(mode_id, weapon_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_lb_score ON leaderboard(score DESC);

    CREATE TABLE IF NOT EXISTS site_visitors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      visitor_key TEXT NOT NULL UNIQUE,
      first_seen_at TEXT NOT NULL,
      last_seen_at TEXT NOT NULL,
      last_page TEXT DEFAULT '/',
      is_playing INTEGER NOT NULL DEFAULT 0,
      current_mode TEXT DEFAULT NULL,
      current_weapon TEXT DEFAULT NULL,
      total_hits INTEGER NOT NULL DEFAULT 1,
      total_drills_played INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS daily_visits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      visit_date TEXT NOT NULL,
      visitor_key TEXT NOT NULL,
      is_new_user INTEGER NOT NULL DEFAULT 0,
      played_today INTEGER NOT NULL DEFAULT 0,
      drills_played_today INTEGER NOT NULL DEFAULT 0,
      visit_hits INTEGER NOT NULL DEFAULT 1,
      first_seen_at TEXT NOT NULL,
      last_seen_at TEXT NOT NULL,
      UNIQUE(visit_date, visitor_key)
    );

    CREATE INDEX IF NOT EXISTS idx_visitors_last_seen ON site_visitors(last_seen_at);
    CREATE INDEX IF NOT EXISTS idx_daily_visits_date ON daily_visits(visit_date);
  `);
}

async function initMysql() {
  mysqlPool = mysql.createPool({
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'aimforge',
    waitForConnections: true,
    connectionLimit: 10,
  });
  await mysqlPool.query('SELECT 1');
}

export async function initDatabase() {
  if (DB_TYPE === 'mysql') {
    await initMysql();
    console.log('[DB] Connected to MySQL database');
  } else {
    initSqlite();
    console.log('[DB] Connected to local SQLite database');
  }
}

export async function query(sql, params = []) {
  if (DB_TYPE === 'mysql') {
    const [rows] = await mysqlPool.execute(sql, params);
    return rows;
  }
  const stmt = sqliteDb.prepare(sql);
  return stmt.all(...params);
}

export async function queryOne(sql, params = []) {
  const rows = await query(sql, params);
  return rows[0] || null;
}

export async function execute(sql, params = []) {
  if (DB_TYPE === 'mysql') {
    const [result] = await mysqlPool.execute(sql, params);
    return {
      insertId: result.insertId,
      affectedRows: result.affectedRows,
    };
  }
  const stmt = sqliteDb.prepare(sql);
  const info = stmt.run(...params);
  return {
    insertId: Number(info.lastInsertRowid),
    affectedRows: Number(info.changes),
  };
}

export function getDbType() {
  return DB_TYPE;
}
