/*
 * 意図: サーバー固有パラメータ(custom_int)操作の修正
 * 概要:
 * - INSERT 対象テーブルと ON CONFLICT 対象列を正しく修正
 * - 型付けとデフォルト挿入の挙動を明確化
 */

import { DB } from "../index";

// サーバー固有パラメータ格納テーブル

/**
 * サーバー固有のパラメータをユーザーに付与・更新
 * @param guild_id サーバーID
 * @param item_id アイテム識別文字列
 * @param user_id ユーザーID
 * @param value 代入値
 */
export function setCustomItem(
    guild_id: string,
    item_id: string,
    user_id: string,
    value: number
): void {
    const statement = DB.MAIN.prepare(`
        INSERT INTO custom_int (
            guildId,
            itemId,
            userId,
            value
        ) VALUES (
            @GuildId,
            @ItemId,
            @UserId,
            @Value
        )
        ON CONFLICT (guildId, itemId, userId)
        DO UPDATE SET
            value = excluded.value;
    `);

    statement.run({
        GuildId: guild_id,
        ItemId: item_id,
        UserId: user_id,
        Value: value
    });
}

/**
 * ユーザーのサーバー固有パラメータを取得
 * @param guild_id サーバーID
 * @param item_id アイテム識別文字列
 * @param user_id ユーザーID
 * @returns 
 */
export function getCustomItem(
    guild_id: string,
    item_id: string,
    user_id: string
): number {
    const statement = DB.MAIN.prepare(`
            SELECT value
            FROM custom_int
            WHERE guildId = @GuildId
                AND itemId = @ItemId
                AND userId = @UserId
        `);
    const row = statement.get({
        GuildId: guild_id,
        ItemId: item_id,
        UserId: user_id
    }) as {
        value: number
    } | undefined;

    let ret: number;
    if (row === undefined) {
        ret = 0;
        setCustomItem(guild_id, item_id, user_id, ret);
    } else {
        ret = row.value;
    }
    return ret;
}