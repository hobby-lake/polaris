import { EmbedBuilder, Events, ModalSubmitInteraction, MessageFlags, TextChannel } from "discord.js";
import { getFeatureOption } from "../database/main/feature";

const PR_MODAL_ID = "pr_modal";

export default {
    name: Events.InteractionCreate,
    async execute(interaction: ModalSubmitInteraction) {
        if (!interaction.isModalSubmit()) return;
        if (interaction.customId !== PR_MODAL_ID) return;

        if (!interaction.guild) {
            return await interaction.reply({
                content: "このコマンドはサーバー内でのみ使用できます。",
                flags: MessageFlags.Ephemeral
            });
        }

        const channelId = getFeatureOption("pr", interaction.guild.id).channelId;
        if (!channelId) {
            return await interaction.reply({
                content: "送信先チャンネルがDBで設定されていません。管理者に設定を依頼してください。",
                flags: MessageFlags.Ephemeral
            });
        }

        const targetChannel = interaction.guild.channels.cache.get(channelId);
        if (!targetChannel || !targetChannel.isTextBased()) {
            return await interaction.reply({
                content: "送信先チャンネルが見つからないか、送信できません。",
                flags: MessageFlags.Ephemeral
            });
        }
        const channel = targetChannel as TextChannel;

        const activityName = interaction.fields.getTextInputValue("activityName");
        const activityLocation = interaction.fields.getTextInputValue("activityLocation");
        const freeText = interaction.fields.getTextInputValue("notes");

        const formattedLocations = activityLocation
            .split(",")
            .map(url => url.trim())
            .filter(url => url.length > 0)
            .join("\n");

        const embed = new EmbedBuilder()
            .setTitle(activityName)
            .setColor(0x00bfff)
            .addFields(
                { name: "活動場所", value: formattedLocations || "なし" }
            )
            .setDescription(freeText.length > 0 ? freeText : "（記載なし）");

        await channel.send({
            content: interaction.user.toString(),
            embeds: [embed]
        });

        return await interaction.reply({
            content: "プロモーション投稿を送信しました。",
            flags: MessageFlags.Ephemeral
        });
    }
};
