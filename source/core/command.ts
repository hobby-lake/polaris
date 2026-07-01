import { ChatInputCommandInteraction, EmbedBuilder, InteractionResponse, MessageFlags, PermissionFlagsBits, SlashCommandBuilder, SlashCommandSubcommandsOnlyBuilder, ChannelType, TextChannel } from "discord.js";
import { getFeatureOption, setFeatureOption } from "../database/main/feature";

import type { FeatureOption } from "../database/main/feature";

// スラッシュコマンドの共通部分

/**
 * スラッシュコマンドの概要
 * - feature_id: コマンド名(入力値),
 * - manual_embed: 埋め込みマニュアル,
 * - custom_text_description: 固有文字列に関する説明,
 */
export type CommandInformation = {
    feature_id: string,
    manual_embed: EmbedBuilder,
    custom_text_description: string,
}

/**
 * サブコマンドの概要(配列化用)
 * - name: コマンド名(入力値となる)
 * - description: エンドユーザー向けの説明
 * - implement: コマンドの実装
 */
export type SubCommandInformation = {
    name:string,
    description:string,
    // Changed to return a Promise of InteractionResponse<boolean> so callers can await replies.
    // 修正理由: 非同期で reply を行い、その結果（InteractionResponse）を呼び出し元で扱いたいため。
    run(
        interaction: ChatInputCommandInteraction,
    ): Promise<InteractionResponse<boolean>>;
}

/**
 * 機能共通処理の定義
 * @param builder ビルダー本体
 * @param info コマンド情報
 * @returns 改変後のビルダー
 */
export function CommandBase(
    builder:SlashCommandBuilder, 
    info:CommandInformation
):SlashCommandSubcommandsOnlyBuilder{
    return builder
    .addSubcommand(sub => 
        sub
        .setName("help")
        .setDescription("マニュアルを閲覧します。(コマンド送信者以外には見えません)")
    )
    .addSubcommand(sub => 
        sub
        .setName("config")
        .setDescription("[管理者用]機能の設定をします。")
        .addChannelOption(option =>
            option
            .setName("set_channel")
            .setDescription("送信先チャンネルを設定します。")
            .setRequired(false)
            .addChannelTypes(ChannelType.GuildText)
        )
        .addStringOption(option =>
            option
            .setName("set_text")
            .setDescription(info.custom_text_description)
            .setRequired(false)
        )
    )
}

/**
 * 機能共通処理の実装
 * @param interaction コマンド入力イベント
 * @param info コマンド情報
 * @returns 共通処理をスキップした場合にfalse
 */
export async function ImplCommandBase(
    interaction: ChatInputCommandInteraction,
    info:CommandInformation
):Promise<InteractionResponse<boolean>|null>{
    const SUB = interaction.options.getSubcommand();
    let isReplied:InteractionResponse<boolean>|null = null;

    switch(SUB){
        case "help":
            isReplied = await interaction.reply({
                embeds: [info.manual_embed],
                flags: MessageFlags.Ephemeral
            });
            break;
        case "config":
            if (interaction.guild === null) {
                isReplied = await interaction.reply({
                    content: "このコマンドはサーバー内でのみ使用できます。",
                    flags: MessageFlags.Ephemeral
                });
                break;
            }

            const prevOption = getFeatureOption(info.feature_id, interaction.guild.id);
            const requestedChannel = interaction.options.getChannel("set_channel");
            const requestedText = interaction.options.getString("set_text");

            const newOption: FeatureOption = {
                roleId: prevOption.roleId,
                categoryId: prevOption.categoryId,
                channelId: requestedChannel && typeof (requestedChannel as TextChannel).id === "string"
                    ? (requestedChannel as TextChannel).id
                    : prevOption.channelId,
                customText: requestedText !== null
                    ? requestedText
                    : prevOption.customText
            };

            if (requestedText !== null && info.custom_text_description === "この機能では無効です。") {
                isReplied = await interaction.reply({
                    content: "この機能ではカスタムテキストの設定はできません。",
                    flags: MessageFlags.Ephemeral
                });
                break;
            }

            if (newOption.channelId === prevOption.channelId && newOption.customText === prevOption.customText) {
                isReplied = await interaction.reply({
                    content: "変更項目が指定されていません。チャンネルかテキストを指定してください。",
                    flags: MessageFlags.Ephemeral
                });
                break;
            }

            setFeatureOption(
                info.feature_id,
                interaction.guild.id,
                newOption
            );
            isReplied = await interaction.reply({
                content: "設定を保存しました。",
                flags: MessageFlags.Ephemeral
            });
            break;
        default:
            break;
    }

    return isReplied;
}

