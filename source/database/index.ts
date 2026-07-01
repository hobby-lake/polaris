/*
 * 意図: database モジュールの初期化を安全かつ静的解析に強くリファクタ
 * 概要:
 * - データベース格納ディレクトリを自動作成してファイルが存在しないことによる例外を防止
 * - DB のオープンをラップしてエラー時に有意義な例外を出す
 * - Object.entries の型アサーションで各 DB インスタンスに対する操作を明確化
 */

import fs from 'node:fs';
import Database from 'better-sqlite3';
import path from 'node:path';
import { MAIN_PATH } from '../core/data';

const DIRECTORY = "database";
const DB_DIR = path.join(MAIN_PATH.DATA, DIRECTORY);
fs.mkdirSync(DB_DIR, { recursive: true });

const DB_PATH = {
    LOG: path.join(DB_DIR, "log.sqlite"),
    MAIN: path.join(DB_DIR, "main.sqlite"),
    CACHE: path.join(DB_DIR, "cache.sqlite"),
} as const;

function openDatabase(filePath: string): InstanceType<typeof Database> {
    try {
        return new Database(filePath);
    } catch (err) {
        throw new Error(`Failed to open database file "${filePath}": ${(err as Error).message}`);
    }
}

/**
 * SQLiteデータベースインスタンス
 */
export const DB = {
    LOG: openDatabase(DB_PATH.LOG),
    MAIN: openDatabase(DB_PATH.MAIN),
    CACHE: openDatabase(DB_PATH.CACHE),
} as const;
export type DatabaseKey = keyof typeof DB;

// 共通設定
for (const db of Object.values(DB) as InstanceType<typeof Database>[]) {
    db.pragma('journal_mode = WAL');
    db.pragma('synchronous = NORMAL');
    db.pragma('foreign_keys = ON');
    db.pragma('busy_timeout = 5000');
    db.pragma('cache_size = -20000');
}

// 個別設定
DB.LOG.pragma('temp_store = MEMORY');
DB.MAIN.pragma('temp_store = FILE');
DB.CACHE.pragma('temp_store = DEFAULT');