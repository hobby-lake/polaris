import { ChatInputCommandInteraction, EmbedBuilder, InteractionResponse, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import { CommandBase, CommandInformation, ImplCommandBase } from "../core/command";
import { getFeatureOption, setFeatureStatus } from "../database/main/feature";
import { registerFeature } from "../core/data";

const FEATURE_ID = "JoinLogger";
const COMMAND_NAME = "joinlog";

const FEATURE_INFORMATION: CommandInformation = {
    feature_id: FEATURE_ID,
    manual_embed: new EmbedBuilder({
        title: "入室ログ設定",
        description: "入室ログを送信するチャンネルとカスタムテキストを設定します。",
        fields: [
            {
                name: "使い方",
                value: "/joinlog config で送信先チャンネルを設定し、必要であればカスタムテキストを追加します。"
            },
            {
                name: "注意",
                value: "このコマンドは管理者のみ使用できます。"
            }
        ],
        color: 0x90ee90
    }),
    custom_text_description: "入室メッセージの末尾に付加するテキストを設定します。"
};

registerFeature({
    featureId: FEATURE_ID,
    displayName: "入室ログ設定",
    kind: "command",
    modulePath: "commands/joinLog"
});

const COMMAND_DATA = CommandBase(new SlashCommandBuilder(), FEATURE_INFORMATION)
    .setName(COMMAND_NAME)
    .setDescription("入室ログの送信先チャンネルとメッセージを設定します。")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setDMPermission(false);

export default {
    data: COMMAND_DATA,

    async execute(
        interaction: ChatInputCommandInteraction
    ): Promise<InteractionResponse<boolean> | null> {
        const SUB = interaction.options.getSubcommand();
        const hasReplyByCommons: InteractionResponse<boolean> | null = await ImplCommandBase(interaction, FEATURE_INFORMATION);
        if (hasReplyByCommons !== null) {
            if (SUB === "config" && interaction.guild !== null) {
                const requestedChannel = interaction.options.getChannel("set_channel");
                const requestedText = interaction.options.getString("set_text");
                if ((requestedChannel !== null || requestedText !== null) && getFeatureOption(FEATURE_ID, interaction.guild.id).channelId !== null) {
                    setFeatureStatus(FEATURE_ID, interaction.guild.id, 1);
                }
            }
            return hasReplyByCommons;
        }

        return await interaction.reply({
            content: "不明なサブコマンドです。",
            flags: MessageFlags.Ephemeral
        });
    }
};
