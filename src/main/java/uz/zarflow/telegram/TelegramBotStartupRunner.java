package uz.zarflow.telegram;

import java.util.List;
import java.util.Locale;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.MessageSource;
import org.springframework.stereotype.Component;

import org.telegram.telegrambots.meta.api.objects.commands.BotCommand;

@Component
@ConditionalOnProperty(prefix = "zarflow.telegram", name = "register-webhook", havingValue = "true")
class TelegramBotStartupRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(TelegramBotStartupRunner.class);

    private static final List<BotCommand> COMMANDS_UZ = List.of(
            new BotCommand("start", "Botni ishga tushirish"),
            new BotCommand("today", "Bugungi kirim-chiqim"),
            new BotCommand("week", "Haftalik hisobot"),
            new BotCommand("month", "Oylik hisobot"),
            new BotCommand("balance", "Hisoblar balansi"),
            new BotCommand("debt", "Qarzlaringiz"),
            new BotCommand("undo", "Oxirgi yozuvni bekor qilish"),
            new BotCommand("app", "ZarFlow ilovasini ochish"),
            new BotCommand("help", "Yordam"),
            new BotCommand("feedback", "Taklif va feedback"));

    private static final List<BotCommand> COMMANDS_RU = List.of(
            new BotCommand("start", "Запустить бота"),
            new BotCommand("today", "Доход и расход за сегодня"),
            new BotCommand("week", "Отчёт за неделю"),
            new BotCommand("month", "Отчёт за месяц"),
            new BotCommand("balance", "Баланс по счетам"),
            new BotCommand("debt", "Ваши долги"),
            new BotCommand("undo", "Отменить последнюю запись"),
            new BotCommand("app", "Открыть приложение ZarFlow"),
            new BotCommand("help", "Помощь"),
            new BotCommand("feedback", "Предложения и отзывы"));

    private static final List<BotCommand> COMMANDS_EN = List.of(
            new BotCommand("start", "Start the bot"),
            new BotCommand("today", "Today's income and expenses"),
            new BotCommand("week", "Weekly report"),
            new BotCommand("month", "Monthly report"),
            new BotCommand("balance", "Account balances"),
            new BotCommand("debt", "Your debts"),
            new BotCommand("undo", "Undo the last entry"),
            new BotCommand("app", "Open the ZarFlow app"),
            new BotCommand("help", "Help"),
            new BotCommand("feedback", "Feedback"));

    private final TelegramGateway gateway;
    private final TelegramBotProperties properties;
    private final MessageSource messageSource;

    TelegramBotStartupRunner(TelegramGateway gateway, TelegramBotProperties properties, MessageSource messageSource) {
        this.gateway = gateway;
        this.properties = properties;
        this.messageSource = messageSource;
    }

    @Override
    public void run(ApplicationArguments args) {
        // Off the startup critical path: these are blocking Telegram API calls, and
        // ApplicationRunner.run() otherwise delays "Started Application" (and any
        // deployment tooling waiting on it) until all four complete or time out.
        Thread.ofVirtual().start(this::registerWithTelegram);
    }

    void registerWithTelegram() {
        tryRun("setWebhook", () -> gateway.setWebhook(
                webhookUrl() + TelegramWebhookController.WEBHOOK_PATH,
                properties.webhookSecret(),
                List.of("message", "callback_query"),
                false));
        tryRun("setChatMenuButton", () -> gateway.setChatMenuButton("ZarFlow", properties.miniAppUrl()));
        tryRun("setMyCommands(uz/default)", () -> gateway.setMyCommands(COMMANDS_UZ, null));
        tryRun("setMyCommands(ru)", () -> gateway.setMyCommands(COMMANDS_RU, "ru"));
        tryRun("setMyCommands(en)", () -> gateway.setMyCommands(COMMANDS_EN, "en"));
        tryRun("setMyName(default)", () -> gateway.setMyName("ZarFlow", null));
        tryRun("setMyName(ru)", () -> gateway.setMyName("ZarFlow", "ru"));
        tryRun("setMyName(en)", () -> gateway.setMyName("ZarFlow", "en"));
        tryRun("setMyShortDescription(uz/default)", () -> gateway.setMyShortDescription(
                messageSource.getMessage("bot.my-short-description", null, Locale.of("uz")), null));
        tryRun("setMyShortDescription(ru)", () -> gateway.setMyShortDescription(
                messageSource.getMessage("bot.my-short-description", null, Locale.of("ru")), "ru"));
        tryRun("setMyShortDescription(en)", () -> gateway.setMyShortDescription(
                messageSource.getMessage("bot.my-short-description", null, Locale.of("en")), "en"));
        tryRun("setMyDescription(uz/default)", () -> gateway.setMyDescription(
                messageSource.getMessage("bot.my-description", null, Locale.of("uz")), null));
        tryRun("setMyDescription(ru)", () -> gateway.setMyDescription(
                messageSource.getMessage("bot.my-description", null, Locale.of("ru")), "ru"));
        tryRun("setMyDescription(en)", () -> gateway.setMyDescription(
                messageSource.getMessage("bot.my-description", null, Locale.of("en")), "en"));
    }

    private String webhookUrl() {
        String url = properties.webhookUrl();
        return url.endsWith("/") ? url.substring(0, url.length() - 1) : url;
    }

    private void tryRun(String step, Runnable action) {
        try {
            action.run();
        } catch (TelegramGatewayException ex) {
            log.error("Telegram bot startup step failed: {}", step);
        }
    }

}
