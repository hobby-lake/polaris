import { ChatInputCommandInteraction, EmbedBuilder, InteractionResponse, MessageFlags, SlashCommandBuilder, SlashCommandSubcommandsOnlyBuilder } from "discord.js";
import { CommandBase, CommandInformation, ImplCommandBase, SubCommandInformation } from "../core/command";
import { getFeatureStatus } from "../database/main/feature";
import { FEATURES, registerFeature } from "../core/data";

/**
 * コマンド情報
 */
const FEATURE_INFORMATION: CommandInformation = {
    feature_id: "check",
    manual_embed: new EmbedBuilder({
        title: "使用方法",
        fields: [
            {name: "コマンド形式", value: "/check [確認したい項目のカテゴリ] [確認したい項目の成否値]"},
            {name: "1.", value: "形式に沿ってコマンドを送信してください。"},
            {name: "2.", value: "選択した項目すべての埋め込みが実行者にのみ見える形で送信されます。"},
            {
                name: "備考", 
                value: `Bot操作が許可されているチャンネルでのみ使用が可能です。`
            }
        ],
        color: 0x90ee90
    }),
    custom_text_description: "この機能では無効です。"
}

// コマンド自身を FEATURES 配列に登録
registerFeature({
    featureId: FEATURE_INFORMATION.feature_id,
    displayName: "チェックコマンド",
    kind: "command",
    modulePath: "commands/check"
});

// サブコマンドの配列
const SUB_COMMANDS:SubCommandInformation[] = [
    {
        name: "status",
        description: "Bot の各機能の有効状態を表示します。",
        async run(interaction: ChatInputCommandInteraction): Promise<InteractionResponse<boolean>>{
            const guildId = interaction.guild ? interaction.guild.id : "DirectMessage";
            const features = FEATURES.map(feature => ({ id: feature.featureId, name: feature.displayName }));

            const fields = features.map(f => {
                const s = getFeatureStatus(f.id, guildId);
                let statusText: string;
                switch(s){
                    case 1:
                        statusText = "稼働中";
                        break;
                    case 0:
                        statusText = "停止(正常)";
                        break;
                    default:
                        statusText = `未登録/例外(${s})`;
                        break;
                }
                return { name: f.name, value: statusText };
            });

            const embed = new EmbedBuilder({
                title: "機能ステータス",
                description: `サーバー: ${interaction.guild ? interaction.guild.name : "DirectMessage"}`,
                fields: fields,
                color: 0x90ee90
            });

            // 実行者にのみ見える形で応答
            return await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
        }
    },
    {
        name: "ping",
        description: "単純に応答をチェックします。",
        async run(interaction: ChatInputCommandInteraction): Promise<InteractionResponse<boolean>>{
            const wsPing = interaction.client.ws?.ping ? Math.round(interaction.client.ws.ping) : -1;
            const latency = Date.now() - interaction.createdTimestamp;
            return await interaction.reply({ content: `Pong! ws: ${wsPing}ms, latency: ${latency}ms`, flags: MessageFlags.Ephemeral });
        }
    }
];

/**
 * コマンドビルダー
 */
let tempCommandData = CommandBase(new SlashCommandBuilder(), FEATURE_INFORMATION)
    .setName(FEATURE_INFORMATION.feature_id)
    .setDescription("Bot機能の各種状態を確認します。")
SUB_COMMANDS.forEach(subCommand => {
    tempCommandData.addSubcommand(sub =>
        sub
        .setName(subCommand.name)
        .setDescription(subCommand.description)
    )
});
const COMMAND_DATA = tempCommandData;

/**
 * 動的読み込み用の既定処理
 */
export default {
    data: COMMAND_DATA,

    async execute(
        interaction: ChatInputCommandInteraction
    ):Promise<InteractionResponse<boolean>|null>{
        const hasReplyByCommons: InteractionResponse<boolean>|null = await ImplCommandBase(interaction, FEATURE_INFORMATION)
        if (hasReplyByCommons !== null) return hasReplyByCommons;

        const SUB = interaction.options.getSubcommand();

        const target = SUB_COMMANDS.find(sc => sc.name === SUB);
        if (target !== undefined) {
            try {
                const resp = await target.run(interaction);
                return resp;
            } catch (err) {
                console.error("[ERR] check command subhandler failed:", err);
                return await interaction.reply({
                    content: "内部エラーです。\n数日を経ても修正されない場合は管理者に問い合わせをお願いします。",
                    flags: MessageFlags.Ephemeral
                });
            }
        } else {
            // 定義されていないサブコマンドが選択された場合の保険
            return await interaction.reply({
                content: "不明なサブコマンドです。",
                flags: MessageFlags.Ephemeral
            });
        }
    }
}