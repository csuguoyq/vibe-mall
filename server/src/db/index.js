import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from '../config.js';
import { SCHEMA } from './schema.js';

if (config.dbFile !== ':memory:') {
  fs.mkdirSync(path.dirname(config.dbFile), { recursive: true });
}

export const db = new DatabaseSync(config.dbFile);
db.exec('PRAGMA foreign_keys = ON');
db.exec(SCHEMA);

/** 查询多条记录 */
export function all(sql, params = []) {
  return db.prepare(sql).all(...params);
}

/** 查询单条记录，不存在时返回 undefined */
export function get(sql, params = []) {
  return db.prepare(sql).get(...params);
}

/** 执行增删改，返回 { changes: 影响行数, lastInsertRowid: 最近一次 INSERT 生成的自增主键 } */
export function run(sql, params = []) {
  return db.prepare(sql).run(...params);
}

/**
 * 同步事务：fn 抛错则整体回滚。
 * SQLite 驱动是同步的，BEGIN 到 COMMIT 之间不会穿插其他请求。
 */
export function transaction(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function nowIso() {
  return new Date().toISOString();
}

/** 是否违反唯一索引 */
export function isUniqueViolation(err) {
  return err.code === 'ERR_SQLITE_ERROR' && err.message.includes('UNIQUE constraint failed');
}
