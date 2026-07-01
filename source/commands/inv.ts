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
import { CommandBase, CommandInformation, ImplCommandBase } from "../core/command";
import { registerFeature } from "../core/data";

const FEATURE_INFORMATION: CommandInformation = {
    feature_id: "inv",
    manual_embed: new EmbedBuilder({
        title: "招待状",
        description: "主題と参加者管理付きの招待状を生成します。",
        fields: [
            {
                name: "使い方",
                value: "/inv send を実行してモーダルを開きます。"
            },
            {
                name: "注意",
                value: "この機能では招待状の主催者と参加者を管理できます。"
            }
        ],
        color: 0x90ee90
    }),
    custom_text_description: "この機能では無効です。"
};

registerFeature({
    featureId: FEATURE_INFORMATION.feature_id,
    displayName: "招待状送信",
    kind: "command",
    modulePath: "commands/inv"
});

const COMMAND_DATA = CommandBase(new SlashCommandBuilder(), FEATURE_INFORMATION)
    .setName(FEATURE_INFORMATION.feature_id)
    .setDescription("招待状を送ります。")
    .addSubcommand(sub =>
        sub
            .setName("send")
            .setDescription("招待状作成用のモーダルを表示します。")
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

        const targetChannel = interaction.channel;
        if (!targetChannel || !("isTextBased" in targetChannel) || !targetChannel.isTextBased()) {
            return await interaction.reply({
                content: "招待状はテキストチャンネルでのみ作成できます。",
                flags: MessageFlags.Ephemeral
            });
        }

        const modal = new ModalBuilder({
            custom_id: "inv_modal",
            title: "招待状を作成",
            components: [
                new ActionRowBuilder<TextInputBuilder>({
                    components: [
                        new TextInputBuilder({
                            custom_id: "subject",
                            label: "主題",
                            style: TextInputStyle.Short,
                            required: true
                        })
                    ]
                }),
                new ActionRowBuilder<TextInputBuilder>({
                    components: [
                        new TextInputBuilder({
                            custom_id: "people",
                            label: "指定人数",
                            style: TextInputStyle.Short,
                            required: true
                        })
                    ]
                }),
                new ActionRowBuilder<TextInputBuilder>({
                    components: [
                        new TextInputBuilder({
                            custom_id: "description",
                            label: "説明",
                            style: TextInputStyle.Paragraph,
                            required: true
                        })
                    ]
                })
            ]
        });

        await interaction.showModal(modal);
        return null;
    }
};
