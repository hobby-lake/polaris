import {
    ActionRowBuilder,
    ChatInputCommandInteraction,
    EmbedBuilder,
    InteractionResponse,
    MessageFlags,
    ModalBuilder,
    SlashCommandBuilder,
    TextInputBuilder,
    TextInputStyle
} from "discord.js";
import { getFeatureOption } from "../database/main/feature";
import { CommandBase, CommandInformation, ImplCommandBase } from "../core/command";
import { registerFeature } from "../core/data";

const FEATURE_INFORMATION: CommandInformation = {
    feature_id: "pr",
    manual_embed: new EmbedBuilder({
        title: "自己紹介投稿",
        description: "任意の内容から自己紹介文を整形して指定のチャンネルに送信します。",
        fields: [
            {
                name: "使い方",
                value: "1./pr send を実行してください\n2.入力画面が出ますので各項目入力してください\n3.送信すると専用のチャンネルに投稿されます。"
            },
            {
                name: "注意",
                value: "送信先チャンネルはDBから読み込まれます。管理者があらかじめチャネル設定を行ってください。"
            }
        ],
        color: 0x90ee90
    }),
    custom_text_description: "この機能では無効です。"
};

registerFeature({
    featureId: FEATURE_INFORMATION.feature_id,
    displayName: "自己紹介投稿",
    kind: "command",
    modulePath: "commands/promotion"
});

const COMMAND_DATA = CommandBase(new SlashCommandBuilder(), FEATURE_INFORMATION)
    .setName(FEATURE_INFORMATION.feature_id)
    .setDescription("自己紹介用のコマンドです。")
    .addSubcommand(sub =>
        sub
            .setName("send")
            .setDescription("指定のフォーマットに沿った自己紹介文を作成・投稿します。")
    );

export default {
    data: COMMAND_DATA,

    async execute(
        interaction: ChatInputCommandInteraction
    ): Promise<InteractionResponse<boolean> | null> {
        const hasReplyByCommons: InteractionResponse<boolean> | null = await ImplCommandBase(interaction, FEATURE_INFORMATION);
        if (hasReplyByCommons !== null) return hasReplyByCommons;

        const SUB = interaction.options.getSubcommand();
        if (SUB !== "send") {
            return await interaction.reply({
                content: "不明なサブコマンドです。",
                flags: MessageFlags.Ephemeral
            });
        }

        if (interaction.guild === null) {
            return await interaction.reply({
                content: "このコマンドはサーバー内でのみ使用できます。",
                flags: MessageFlags.Ephemeral
            });
        }

        const channelId = getFeatureOption(FEATURE_INFORMATION.feature_id, interaction.guild.id).channelId;
        if (!channelId) {
            return await interaction.reply({
                content: "送信先チャンネルがDBに登録されていません。管理者に設定を依頼してください。",
                flags: MessageFlags.Ephemeral
            });
        }

        const modal = new ModalBuilder({
            custom_id: "pr_modal",
            title: "プロモーション投稿",
            components: [
                new ActionRowBuilder<TextInputBuilder>({
                    components: [
                        new TextInputBuilder({
                            custom_id: "activityName",
                            label: "活動名",
                            style: TextInputStyle.Short,
                            required: true
                        })
                    ]
                }),
                new ActionRowBuilder<TextInputBuilder>({
                    components: [
                        new TextInputBuilder({
                            custom_id: "activityLocation",
                            label: "活動場所（URLをカンマ区切り）",
                            style: TextInputStyle.Paragraph,
                            required: true
                        })
                    ]
                }),
                new ActionRowBuilder<TextInputBuilder>({
                    components: [
                        new TextInputBuilder({
                            custom_id: "notes",
                            label: "自由記入欄",
                            style: TextInputStyle.Paragraph,
                            required: false
                        })
                    ]
                })
            ]
        });

        await interaction.showModal(modal);
        return null;
    }
};
