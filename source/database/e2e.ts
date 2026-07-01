/*
 * 意図: データベースモジュールのE2Eテスト
 * 概要:
 * - スキーマ初期化後に代表的なCRUD操作（credentials, custom_int, feature）の読み書きを検証
 * - 失敗時は process.exit(1) でエラーを示す
 */

/*
 * 意図: データベースモジュールのE2Eテスト
 * 概要:
 * - スキーマ初期化後に代表的なCRUD操作（credentials, custom_int, feature）の読み書きを検証
 * - 失敗時は process.exit(1) でエラーを示す
 */

import fs from 'node:fs';
import path from 'node:path';

async function run() {
    const dataDir = path.join(process.cwd(), 'data', 'database');

    // テスト開始前に既存のDBを一旦削除してクリーンな状態を作る
    try {
        if (fs.existsSync(dataDir)) {
            for (const f of fs.readdirSync(dataDir)) {
                const p = path.join(dataDir, f);
                if (p.endsWith('.sqlite')) fs.unlinkSync(p);
            }
        }
    } catch (err) {
        console.error('failed to clean db files:', err);
        process.exit(1);
    }

    // DB モジュールはファイル削除後にロードする（ファイル操作と競合しないようにする）
    try {
        // require を使って CommonJS 方式でロードする（ファイル削除と競合しない）
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const { initSchema } = require('./schema');
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const { getRoleIdFromTag, registerRoleIdByTag } = require('./main/credential');
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const { setCustomItem, getCustomItem } = require('./main/customs');
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const { setFeatureStatus, getFeatureStatus, setFeatureOption, getFeatureOption } = require('./main/feature');

        initSchema();

        // credentials テスト
        registerRoleIdByTag('e2e-test', ['roleA', 'roleB']);
        registerRoleIdByTag('e2e-test', ['roleC']);
        const roles = getRoleIdFromTag('e2e-test');
        if (!Array.isArray(roles) || roles.length !== 3) throw new Error('credentials test failed: unexpected roles ' + JSON.stringify(roles));

        // custom_int テスト
        const guild = 'g-e2e';
        const item = 'points';
        const user = 'u-e2e';
        const initial = getCustomItem(guild, item, user);
        if (initial !== 0) throw new Error('custom_int initial value must be 0');
        setCustomItem(guild, item, user, 42);
        const updated = getCustomItem(guild, item, user);
        if (updated !== 42) throw new Error('custom_int update failed');

        // feature ステータス テスト
        const feat = 'feat-e2e';
        const g = 'g-e2e2';
        const s1 = getFeatureStatus(feat, g);
        if (s1 !== -1) throw new Error('feature initial status must be -1');
        setFeatureStatus(feat, g, 1);
        const s2 = getFeatureStatus(feat, g);
        if (s2 !== 1) throw new Error('feature status update failed');

        // feature option テスト
        setFeatureOption(feat, g, { roleId: 'r1', categoryId: 'c1', channelId: 'ch1', customText: 'hello' });
        const opt = getFeatureOption(feat, g);
        if (opt.roleId !== 'r1' || opt.categoryId !== 'c1' || opt.channelId !== 'ch1' || opt.customText !== 'hello') {
            throw new Error('feature option roundtrip failed: ' + JSON.stringify(opt));
        }

        console.log('E2E tests passed');
        process.exit(0);
    } catch (err) {
        console.error('E2E tests failed:', err);
        process.exit(1);
    }
}

run();
