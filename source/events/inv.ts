import {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    EmbedBuilder,
    Events,
    MessageFlags,
    ModalSubmitInteraction,
    ButtonInteraction,
    TextChannel
} from "discord.js";

const INVITE_MODAL_ID = "inv_modal";
const INVITE_BUTTON_PREFIX = "inv_button:";
const INVITE_BUTTON_ACTIONS = {
    JOIN: "参加",
    CANCEL: "取消",
    RESERVE: "保留"
} as const;

type InviteButtonAction = typeof INVITE_BUTTON_ACTIONS[keyof typeof INVITE_BUTTON_ACTIONS];

type ListEntry = {
    id: string;
    mention: string;
};

function createInviteButtons() {
    return new ActionRowBuilder<ButtonBuilder>().setComponents(
        new ButtonBuilder()
            .setCustomId(`${INVITE_BUTTON_PREFIX}${INVITE_BUTTON_ACTIONS.JOIN}`)
            .setLabel(INVITE_BUTTON_ACTIONS.JOIN)
            .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
            .setCustomId(`${INVITE_BUTTON_PREFIX}${INVITE_BUTTON_ACTIONS.RESERVE}`)
            .setLabel(INVITE_BUTTON_ACTIONS.RESERVE)
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId(`${INVITE_BUTTON_PREFIX}${INVITE_BUTTON_ACTIONS.CANCEL}`)
            .setLabel(INVITE_BUTTON_ACTIONS.CANCEL)
            .setStyle(ButtonStyle.Danger)
    );
}

function normalizeIdFromMention(mention: string): string | null {
    const match = mention.match(/^<@!?([0-9]+)>$/);
    return match ? match[1] : null;
}

function parseList(value: string): ListEntry[] {
    if (!value || value.trim().length === 0 || value.trim() === "なし") {
        return [];
    }

    return value
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(Boolean)
        .map(mention => ({
            id: normalizeIdFromMention(mention) ?? mention,
            mention
        }));
}

function renderList(list: ListEntry[]) {
    if (!list.length) return "なし";
    return list.map(entry => entry.mention).join("\n");
}

function buildInviteEmbed(
    subject: string,
    host: string,
    maxParticipants: number,
    description: string,
    participants: ListEntry[],
    reserves: ListEntry[]
) {
    return new EmbedBuilder()
        .setTitle(subject || "招待状")
        .setColor(0x00bfff)
        .addFields(
            { name: "主催", value: host || "(不明)", inline: false },
            { name: "人数", value: String(maxParticipants), inline: false },
            { name: "説明", value: description || "(なし)", inline: false },
            { name: "参加者", value: renderList(participants), inline: false },
            { name: "保留者", value: renderList(reserves), inline: false }
        );
}

function getFieldValue(fields: readonly { name: string; value: string }[], name: string): string | null {
    const found = fields.find(f => f.name === name);
    return found ? found.value : null;
}

function getInviteStateFromEmbed(embed: ReturnType<EmbedBuilder["toJSON"]>) {
    const rawFields = embed.fields ?? [];
    const subject = embed.title ?? "(未設定)";
    const host = getFieldValue(rawFields, "主催") ?? "(不明)";
    const peopleValue = getFieldValue(rawFields, "人数") ?? "0";
    const description = getFieldValue(rawFields, "説明") ?? "(なし)";
    const participantValue = getFieldValue(rawFields, "参加者") ?? "なし";
    const reserveValue = getFieldValue(rawFields, "保留者") ?? "なし";

    const maxParticipants = Number(peopleValue.trim());
    return {
        subject,
        host,
        description,
        maxParticipants: Number.isFinite(maxParticipants) && maxParticipants > 0 ? maxParticipants : 0,
        participants: parseList(participantValue),
        reserves: parseList(reserveValue)
    };
}

function removeUser(list: ListEntry[], userId: string) {
    return list.filter(entry => entry.id !== userId);
}

function hasUser(list: ListEntry[], userId: string) {
    return list.some(entry => entry.id === userId);
}

function compactUnique(list: ListEntry[]) {
    const seen = new Set<string>();
    return list.filter(entry => {
        if (seen.has(entry.id)) return false;
        seen.add(entry.id);
        return true;
    });
}

function ensureUserMention(userId: string, mention: string) {
    return { id: userId, mention };
}

export default {
    name: Events.InteractionCreate,
    async execute(interaction: ModalSubmitInteraction | ButtonInteraction) {
        if (interaction.isModalSubmit()) {
            if (interaction.customId !== INVITE_MODAL_ID) return;

            const channel = interaction.channel;
            if (!channel || typeof (channel as any).send !== "function") {
                return await interaction.reply({
                    content: "この招待状はテキストチャンネルでのみ送信できます。",
                    flags: MessageFlags.Ephemeral
                });
            }

            const subject = interaction.fields.getTextInputValue("subject").trim();
            const people = interaction.fields.getTextInputValue("people").trim();
            const description = interaction.fields.getTextInputValue("description").trim();
            const maxParticipants = Number(people);
            const hostMention = interaction.user.toString();

            if (!subject) {
                return await interaction.reply({
                    content: "主題は必須です。",
                    flags: MessageFlags.Ephemeral
                });
            }
            if (!Number.isInteger(maxParticipants) || maxParticipants <= 0) {
                return await interaction.reply({
                    content: "指定人数は正の整数を入力してください。",
                    flags: MessageFlags.Ephemeral
                });
            }

            const embed = buildInviteEmbed(subject, hostMention, maxParticipants, description, [], []);
            await (channel as any).send({
                content: "@everyone",
                allowedMentions: { parse: ["everyone"] }
            });
            await (channel as any).send({
                embeds: [embed],
                components: [createInviteButtons()]
            });

            return await interaction.reply({
                content: "招待状を送信しました。",
                flags: MessageFlags.Ephemeral
            });
        }

        if (!interaction.isButton()) return;
        if (!interaction.customId.startsWith(INVITE_BUTTON_PREFIX)) return;

        const action = interaction.customId.slice(INVITE_BUTTON_PREFIX.length) as InviteButtonAction;
        const message = interaction.message;
        const embed = message.embeds[0];
        if (!embed) {
            return await interaction.reply({
                content: "招待状の情報を取得できませんでした。",
                flags: MessageFlags.Ephemeral
            });
        }

        const state = getInviteStateFromEmbed(embed.toJSON());
        const userId = interaction.user.id;
        const userMention = interaction.user.toString();
        let participants = state.participants;
        let reserves = state.reserves;
        const host = state.host;
        let changed = false;
        let replyMessage: string | null = null;

        switch (action) {
            case INVITE_BUTTON_ACTIONS.JOIN:
                if (hasUser(participants, userId)) {
                    replyMessage = "あなたはすでに参加者です。";
                    break;
                }
                if (hasUser(reserves, userId)) {
                    if (participants.length < state.maxParticipants) {
                        reserves = removeUser(reserves, userId);
                        participants = [...participants, ensureUserMention(userId, userMention)];
                        changed = true;
                        replyMessage = "保留から参加者に昇格しました。";
                    } else {
                        replyMessage = "参加枠がいっぱいです。現在は保留者です。";
                    }
                    break;
                }
                if (participants.length < state.maxParticipants) {
                    participants = [...participants, ensureUserMention(userId, userMention)];
                    changed = true;
                    replyMessage = "参加者に追加しました。";
                } else {
                    reserves = [...reserves, ensureUserMention(userId, userMention)];
                    changed = true;
                    replyMessage = "参加枠がいっぱいのため、保留者に追加しました。";
                }
                break;

            case INVITE_BUTTON_ACTIONS.RESERVE:
                if (hasUser(reserves, userId)) {
                    replyMessage = "あなたはすでに保留者です。";
                    break;
                }
                if (hasUser(participants, userId)) {
                    participants = removeUser(participants, userId);
                    reserves = [...reserves, ensureUserMention(userId, userMention)];
                    changed = true;
                    replyMessage = "参加者から保留者に移動しました。";
                } else {
                    reserves = [...reserves, ensureUserMention(userId, userMention)];
                    changed = true;
                    replyMessage = "保留者に追加しました。";
                }
                break;

            case INVITE_BUTTON_ACTIONS.CANCEL:
                if (!hasUser(participants, userId) && !hasUser(reserves, userId)) {
                    replyMessage = "参加者または保留者の名簿に存在しません。";
                    break;
                }
                participants = removeUser(participants, userId);
                reserves = removeUser(reserves, userId);
                changed = true;
                replyMessage = "名簿から削除しました。";

                if (participants.length < state.maxParticipants && reserves.length > 0) {
                    const [promoted, ...remaining] = reserves;
                    participants = [...participants, promoted];
                    reserves = remaining;
                    replyMessage += " 保留者から参加者へ繰り上げました。";
                }
                break;

            default:
                replyMessage = "不明な操作です。";
        }

        if (!changed) {
            return await interaction.reply({
                content: replyMessage ?? "操作は完了できませんでした。",
                flags: MessageFlags.Ephemeral
            });
        }

        participants = compactUnique(participants);
        reserves = compactUnique(reserves);

        const updatedEmbed = buildInviteEmbed(
            state.subject,
            host,
            state.maxParticipants,
            state.description,
            participants,
            reserves
        );

        await interaction.update({
            embeds: [updatedEmbed],
            components: [createInviteButtons()]
        });

        return await interaction.followUp({
            content: replyMessage ?? "状態を更新しました。",
            flags: MessageFlags.Ephemeral
        });
    }
};
