import dotenv from 'dotenv';
dotenv.config();

const requiredEnv = [
	'DISCORD_TOKEN',
	'CLIENT_ID'
];
const missingEnv = requiredEnv.filter(key => !process.env[key]?.trim());
if (missingEnv.length > 0) {
	throw new Error(`Missing required environment variables: ${missingEnv.join(', ')}`);
}

const DISCORD_TOKEN = process.env.DISCORD_TOKEN!;
const CLIENT_ID = process.env.CLIENT_ID!;
const DEBUG_GUILD_ID = process.env.DEBUG_GUILD_ID ?? null;

/**
 * 環境変数から読み込んだBot情報
 */
export const BOT = {
	TOKEN: DISCORD_TOKEN,
	ID: CLIENT_ID,
	DEBUG_ON: DEBUG_GUILD_ID,
} as const;

let tempMaintainerId:string[];
if (process.env.MAINTAINER_ID !== null && process.env.MAINTAINER_ID !== undefined) {
	tempMaintainerId = process.env.MAINTAINER_ID.split(',');
} else {
	tempMaintainerId = ['NOBODYHERE'];
}
export const MAINTAINER_IDS:string[] = tempMaintainerId;

/**
 * 機能の種類
 */
export type FeatureKind = "command" | "event" | "unknown";

/**
 * 機能の情報
 */
export type FeatureInfo = {
	featureId: string;
	displayName: string;
	kind: FeatureKind;
	modulePath: string;
};

export const FEATURES: FeatureInfo[] = [];

/**
 * 機能情報を情報配列に登録する
 * @param info 機能の情報
 */
export function registerFeature(info: FeatureInfo): void {
	if (!FEATURES.some(feature => feature.featureId === info.featureId && feature.kind === info.kind)) {
		FEATURES.push(info);
	}
}

/**
 * Source外に配置されるディレクトリ
 */
export const MAIN_PATH = {
	DATA: "data"
}