import { SlashCommandBuilder } from 'discord.js';
import { successEmbed, warningEmbed } from '../../utils/embeds.js';
import { getEconomyData, setEconomyData } from '../../utils/economy.js';
import { botConfig } from '../../config/bot.js';
import { withErrorHandling, createError, ErrorTypes } from '../../utils/errorHandler.js';
import { InteractionHelper } from '../../utils/interactionHelper.js';

const COOLDOWN = 30 * 60 * 1000;
const MIN_WIN = Number(botConfig?.economy?.begMin) || 50;
const MAX_WIN = Number(botConfig?.economy?.begMax) || 200;
const SUCCESS_CHANCE = 0.7;

export default {
    data: new SlashCommandBuilder()
        .setName('beg')
        .setDescription('Wybłagaj kierownika o 5 złotych'),

    execute: withErrorHandling(async (interaction, config, client) => {
        const deferred = await InteractionHelper.safeDefer(interaction);
        if (!deferred) return;
            
            const userId = interaction.user.id;
            const guildId = interaction.guildId;

            let userData = await getEconomyData(client, guildId, userId);
            
            if (!userData) {
                throw createError(
                    "Nie udało się załadować daty.",
                    ErrorTypes.DATABASE,
                    "Nie udało się załadować daty. Spróbuj ponownie później.",
                    { userId, guildId }
                );
            }

            const lastBeg = userData.lastBeg || 0;
            const remainingTime = lastBeg + COOLDOWN - Date.now();

            if (remainingTime > 0) {
                const minutes = Math.floor(remainingTime / 60000);
                const seconds = Math.floor((remainingTime % 60000) / 1000);

                let timeMessage =
                    minutes > 0 ? `${minutes} minute(s)` : `${seconds} second(s)`;

                throw createError(
                    "Cooldown na błaganie Aktywny",
                    ErrorTypes.RATE_LIMIT,
                    `Księciuniu dał ci 5 złotych niedawno odczekaj jeszcze **${timeMessage}**.`,
                    { remainingTime, minutes, seconds, cooldownType: 'beg' }
                );
            }

            const success = Math.random() < SUCCESS_CHANCE;

            let replyEmbed;
            let newCash = userData.wallet;

            if (success) {
                const amountWon =
                    Math.floor(Math.random() * (MAX_WIN - MIN_WIN + 1)) + MIN_WIN;

                newCash += amountWon;

                const successMessages = [
                    `Kierownik dał ci **$${amountWon.toLocaleString()}** złotych do kubeczka.`,
                    `Tomasz Hajto potrącił babe na pasach i wypadła jej torebka! Podjebałeś **$${amountWon.toLocaleString()}** złotych i spierdoliłeś.`,
                    `Ojebałeś pałonga komuś za **$${amountWon.toLocaleString()}** złotych!`,
                    `Znalazłeś **$${amountWon.toLocaleString()}** złotych na ulicy!`,
                    `Dałeś dupy za **$${amountWon.toLocaleString()}** robux!`,
                    `Jakiś bogol rzucił ci **$${amountWon.toLocaleString()}** złotych!`,
                    `Ukradłeś żydowi **$${amountWon.toLocaleString()}** złotych!`,
                ];

                replyEmbed = successEmbed(
                    'Księciunu ci dał',
                    successMessages[
                        Math.floor(Math.random() * successMessages.length)
                    ]
                );
            } else {
                const failMessages = [
                    "Kierownik powiedział ze na piwo ci nie da..",
                    "Ktoś krzyknął 'Znajdź prace!' i uciekłeś.",
                    "Wrózbita Maciej ci podjebał.",
                    "Chciałeś poprosić księciunia, Ale juz go prosiłeś więc wiedział że na piwo.",
                    "Dziwka ze snapchata ojebała cie na nudesy..",
                    "Benjamin netanyahu gadał do ciebie przez lampe i zajebał 5 złotych z ławki.",
                    "Mammon przyjechał na wózku i ci podjebał.",
                ];

                replyEmbed = warningEmbed(
                    'Nie wystarczające środki',
                    failMessages[Math.floor(Math.random() * failMessages.length)]
                );
            }

            userData.wallet = newCash;
userData.lastBeg = Date.now();

            await setEconomyData(client, guildId, userId, userData);

            await InteractionHelper.safeEditReply(interaction, { embeds: [replyEmbed] });
    }, { command: 'beg' })
};
