package uz.zarflow.telegram;

import java.util.List;

import org.telegram.telegrambots.meta.api.objects.commands.BotCommand;
import org.telegram.telegrambots.meta.api.objects.replykeyboard.InlineKeyboardMarkup;

interface TelegramGateway {

    void sendMessage(long chatId, String text, InlineKeyboardMarkup replyMarkup);

    void editMessageText(long chatId, int messageId, String text, InlineKeyboardMarkup replyMarkup);

    /** Unlike {@link #sendMessage}, reports BLOCKED/RATE_LIMITED/FAILED instead of throwing --
     * the broadcast sender needs to react differently to each (docs/PRD.md §9). */
    BroadcastSendResult sendBroadcastMessage(long chatId, String text, InlineKeyboardMarkup replyMarkup);

    BroadcastSendResult sendBroadcastVideo(long chatId, String fileId, String caption, InlineKeyboardMarkup replyMarkup);

    void answerCallbackQuery(String callbackQueryId);

    void setWebhook(String url, String secretToken, List<String> allowedUpdates, boolean dropPendingUpdates);

    void setChatMenuButton(String text, String webAppUrl);

    void setMyCommands(List<BotCommand> commands, String languageCode);

    void setMyName(String name, String languageCode);

    void setMyShortDescription(String shortDescription, String languageCode);

    void setMyDescription(String description, String languageCode);

}
