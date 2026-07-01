/*
 * 意図: 役割タグとロールIDの対応管理を改善
 * 概要:
 * - 検索時・登録時の文字列処理を堅牢にし、重複除去を明確化
 */

import { DB } from "../index";

/**
 * メインデータベースから役割タグに対応するロールID配列の取得
 * @param tag 役割タグ
 * @returns Discord上で有効なロールIDの配列
 */
export function getRoleIdFromTag(tag: string): string[] {
    const statement = DB.MAIN.prepare(`
        SELECT roleId
        FROM credentials
        WHERE roleTag = @Tag
    `);
    const row = statement.get({ Tag: tag }) as { roleId: string } | undefined;

    if (!row || !row.roleId) return [];

    return row.roleId
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
}

/**
 * 指定のタグに任意のIDを登録・更新する
 * @param tag 役割タグ
 * @param ids Discord上で有効なロールIDの配列
 */
export function registerRoleIdByTag(
    tag: string,
    ids: string[]
): void {
    const statement = DB.MAIN.prepare(`
        INSERT INTO credentials (
            roleTag,
            roleId
        ) VALUES (
            @Tag,
            @Id
        )
        ON CONFLICT (roleTag)
        DO UPDATE SET
            roleId = excluded.roleId;
    `);

    const prev_ids = getRoleIdFromTag(tag);
    const new_ids = prev_ids.concat(ids);
    const unduplicates = Array.from(new Set(new_ids.map(s => s.trim()).filter(Boolean)));

    const id = unduplicates.join(',');

    statement.run({
        Tag: tag,
        Id: id
    });
}