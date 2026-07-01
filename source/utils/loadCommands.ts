import path from "path";
import { readdirSync } from "fs";
import { SlashCommandBuilder, SlashCommandSubcommandsOnlyBuilder } from "discord.js";

/**
 * コマンドモジュールの型
 */
export interface CommandModule {
  data:
    | SlashCommandBuilder
    | SlashCommandSubcommandsOnlyBuilder;
  execute?: (...args: any[]) => any;
}

/**
 * フォルダからコマンドの実装を読み込む
 * @returns コマンド情報の辞書
 */
export function loadCommandsFromDist():Record<string, any>[]{
    const commands: Record<string, any>[] = [];
    const basePath = path.join(__dirname, "../../b-debug/commands");

    function walk(dir: string) {
        const entries = readdirSync(dir, { withFileTypes: true });

        for (const entry of entries) {
            const full = path.join(dir, entry.name);

            if (entry.isDirectory()) {
                walk(full);
                continue;
            }

            if (!entry.name.endsWith(".js")) continue;

            let mod: CommandModule | undefined;

            try {
                mod = require(full).default;
            } catch (err) {
                console.error('[ERR]:',`Failed to load command file: ${full}`);
                console.error(err);
                continue;
            }

            if (!mod || !mod.data) {
                console.warn('[WRN]:',`Command file missing "data": ${full}`);
                continue;
            }

            if (
                !("toJSON" in mod.data) ||
                typeof mod.data.toJSON !== "function"
            ) {
                console.warn('[WRN]:',`Invalid command builder in: ${full}`);
                continue;
            }

            commands.push(mod.data.toJSON());
        }
    }

    walk(basePath);
    return commands;
}
