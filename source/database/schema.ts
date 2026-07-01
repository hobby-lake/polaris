/*
 * 意図: データベーススキーマの初期化ロジックを明確化
 * 概要:
 * - 必要なテーブルを存在確認付きで作成する
 * - SQL を分離して読みやすくする
 */

import { DB } from "./index";

/**
 * テーブルの存在確認とスキーマの初期化
 */
export function initSchema(): void {
    // ※ユーザーDM上からのアクセスの場合 guildIdは`DirectMessage`とする。
    DB.MAIN.exec(`
        CREATE TABLE IF NOT EXISTS credentials (
            roleTag TEXT NOT NULL,
            roleId TEXT NOT NULL,
            PRIMARY KEY (roleTag)
        );
        CREATE TABLE IF NOT EXISTS feature (
            featureId TEXT NOT NULL,
            guildId TEXT NOT NULL,
            status INTEGER NOT NULL,
            roleId TEXT,
            categoryId TEXT,
            channelId TEXT,
            customText TEXT,
            PRIMARY KEY (featureId, guildId)
        );
        CREATE TABLE IF NOT EXISTS custom_int (
            guildId TEXT NOT NULL,
            itemId TEXT NOT NULL,
            userId TEXT NOT NULL,
            value INTEGER NOT NULL,
            PRIMARY KEY (guildId, itemId, userId)
        );
    `);

    DB.CACHE.exec(`
        CREATE TABLE IF NOT EXISTS message (
            featureId TEXT NOT NULL,
            guildId TEXT NOT NULL,
            channelId TEXT NOT NULL,
            messageId TEXT NOT NULL,
            PRIMARY KEY (featureId, guildId, channelId)
        );
    `);

    DB.LOG.exec(`
        CREATE TABLE IF NOT EXISTS exception (
            idx TEXT NOT NULL,
            detail TEXT NOT NULL,
            date INTEGER NOT NULL,
            PRIMARY KEY (idx)
        );
    `);
}