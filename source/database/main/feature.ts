/*
 * 意図: feature テーブル操作のバグ修正と堅牢化
 * 概要:
 * - ON CONFLICT 対象を主キー (featureId,guildId) に修正
 * - null 値の扱いを明示化し、型を厳密にする
 */

import { DB } from "../index";
import { TableInfo } from "../utils";

// Bot機能データ格納テーブル

/**
 * ステータスコードについて
 * 0: 正常な非稼働
 * 1: 稼働中
 * 
 * 負の数: 例外停止
 */

/**
 * 機能のステータスコードの取得
 * @param feature_id 機能ID
 * @param guild_id サーバーID
 * @returns 機能のステータスコード
 */
export function getFeatureStatus(
    feature_id: string,
    guild_id: string
): number {
    const statement = DB.MAIN.prepare(`
        SELECT status
        FROM feature
        WHERE featureId = @FeatureId
            AND guildId = @GuildId
    `);
    const row = statement.get({
        FeatureId: feature_id,
        GuildId: guild_id
    }) as { status: number } | undefined;

    if (row === undefined) {
        return -1;
    }
    return row.status;
}

/**
 * 機能のステータスを指定する
 * @param feature_id 機能ID
 * @param guild_id サーバーID
 * @param status_code ステータスコード
 */
export function setFeatureStatus(
    feature_id: string,
    guild_id: string,
    status_code: number
): void {
    const statement = DB.MAIN.prepare(`
        INSERT INTO feature (
            featureId,
            guildId,
            status
        ) VALUES (
            @FeatureId,
            @GuildId,
            @StatusCode
        )
        ON CONFLICT (featureId, guildId)
        DO UPDATE SET
            status = excluded.status;
    `);

    statement.run({
        FeatureId: feature_id,
        GuildId: guild_id,
        StatusCode: status_code
    });
}

/**
 * 機能オプション
 * - ロールID
 * - カテゴリーID
 * - チャンネルID
 * - 機能固有の文字列データ
 */
export type FeatureOption = {
    roleId: string | null,
    categoryId: string | null,
    channelId: string | null,
    customText: string | null
}

/**
 * データをFeatureOptionに加工して取得
 * @param feature_id 機能ID
 * @param guild_id サーバーID
 * @returns interface:FeatureOption
 */
export function getFeatureOption(
    feature_id: string,
    guild_id: string
): FeatureOption {
    const statement = DB.MAIN.prepare(`
        SELECT roleId, categoryId, channelId, customText
        FROM feature
        WHERE featureId = @FeatureId
            AND guildId = @GuildId
    `);
    const row = statement.get({
        FeatureId: feature_id,
        GuildId: guild_id
    }) as FeatureOption | undefined;

    if (row === undefined) {
        return {
            roleId: null,
            categoryId: null,
            channelId: null,
            customText: null
        };
    }
    return {
        roleId: row.roleId ?? null,
        categoryId: row.categoryId ?? null,
        channelId: row.channelId ?? null,
        customText: row.customText ?? null
    };
}

/**
 * 機能オプションを設定
 * @param feature_id 機能ID
 * @param guild_id サーバーID
 * @param option FeatureOption(null許容)
 */
export function setFeatureOption(
    feature_id: string,
    guild_id: string,
    option: FeatureOption,
): void {
    const currentStatus = getFeatureStatus(feature_id, guild_id);

    const statement = DB.MAIN.prepare(`
        INSERT INTO feature (
            featureId,
            guildId,
            status,
            roleId,
            categoryId,
            channelId,
            customText
        ) VALUES (
            @FeatureId,
            @GuildId,
            @Status,
            @RoleId,
            @CategoryId,
            @ChannelId,
            @CustomText
        )
        ON CONFLICT (featureId, guildId)
        DO UPDATE SET
            roleId = excluded.roleId,
            categoryId = excluded.categoryId,
            channelId = excluded.channelId,
            customText = excluded.customText;
    `);

    statement.run({
        FeatureId: feature_id,
        GuildId: guild_id,
        Status: currentStatus >= 0 ? currentStatus : 0,
        RoleId: option.roleId ?? null,
        CategoryId: option.categoryId ?? null,
        ChannelId: option.channelId ?? null,
        CustomText: option.customText ?? null,
    });
}