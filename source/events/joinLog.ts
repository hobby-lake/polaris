import { Events, GuildMember, TextChannel } from "discord.js";
import { getFeatureOption, getFeatureStatus } from "../database/main/feature";
import { registerFeature } from "../core/data";

// 入室ログ

const FEATURE_ID = "JoinLogger";
registerFeature({
    featureId: FEATURE_ID,
    displayName: "入室ログ",
    kind: "event",
    modulePath: "events/joinLog"
});

export default {
    name: Events.GuildMemberAdd,
    async execute(member: GuildMember) {
        const STATUS = getFeatureStatus(FEATURE_ID, member.guild.id);
        switch(STATUS){
            case 0:// 正常停止
                return;
            case 1:// 正常運用
                break;
            default:// 例外停止
                return;
        }

        const CHANNEL_ID = getFeatureOption(FEATURE_ID, member.guild.id).channelId;
        if (CHANNEL_ID === null) {
            return console.log(`[WRN]:`,`Channel id is not registered!`);
        }

        const TEMP_CHANNEL = member.guild.channels.cache.get(CHANNEL_ID);
        if (TEMP_CHANNEL === undefined) {
            return console.log(`[ERR]:`,`Channel is not existed!`);
        } else if (!TEMP_CHANNEL.isTextBased()) {
            return console.log(`[ERR]:`,`This feature is only usable on textchannel.`);
        }

        const CHANNEL = TEMP_CHANNEL as TextChannel;
        const OPTIONS = getFeatureOption(FEATURE_ID, member.guild.id);
        let suffix:string;
        if (OPTIONS.customText === null) {
            suffix = "が参加しました。"
        } else {
            suffix = OPTIONS.customText;
        }

        await CHANNEL.send({
            content: `${member.toString()} ${suffix}`
        })
    }
}