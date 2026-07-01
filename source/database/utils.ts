/*
 * 意図: データベースユーティリティの型安全性を向上
 * 概要:
 * - pragma の戻り値を適切に扱い、空の場合は空配列を返す
 */

import Database from "better-sqlite3";
import { DatabaseKey, DB } from ".";

export interface TableInfo {
  cid: number;                 // カラムの順番（0 始まり）
  name: string;                // カラム名
  type: string;                // 宣言型（TEXT / INTEGER / REAL / BLOB / NUMERIC）
  notnull: 0 | 1;              // NOT NULL 制約（1=NOT NULL, 0=NULL 許容）
  dflt_value: string | null;   // DEFAULT 値（SQL 文字列 or null）
  pk: number;                  // PRIMARY KEY の順序（0=PK でない）
}

/**
 * feature テーブルのプライマリキー順にカラム名を返す
 */
export function getFeatureDataBaseKeys(targetDbKey: DatabaseKey): string[] {
    const raw = DB[targetDbKey].pragma("table_info(feature)") as unknown;
    if (!Array.isArray(raw)) return [];
    const dbInfo = raw as TableInfo[];
    return dbInfo
        .filter(col => col.pk > 0)
        .sort((a, b) => a.pk - b.pk) // プライマリキーの順序で整理
        .map(col => col.name);
}