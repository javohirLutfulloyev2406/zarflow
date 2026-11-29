package uz.zarflow.telegram;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import org.telegram.telegrambots.meta.api.objects.replykeyboard.InlineKeyboardMarkup;
import org.telegram.telegrambots.meta.api.objects.replykeyboard.buttons.InlineKeyboardButton;
import org.telegram.telegrambots.meta.api.objects.replykeyboard.buttons.InlineKeyboardRow;
import org.telegram.telegrambots.meta.api.objects.webapp.WebAppInfo;

import uz.zarflow.user.UserProfiles;

/**
 * One-time scheduled launch broadcast (docs/PRD.md §9 decisions log): a teaser then an
 * announcement, sent to every active user in their own language. {@code broadcast} +
 * {@code broadcast_delivery} (V27) make restarts safe -- ticked by {@link BroadcastScheduler}.
 */
@Service
class BroadcastService {

    private static final Logger log = LoggerFactory.getLogger(BroadcastService.class);
    private static final ZoneId TASHKENT = ZoneId.of("Asia/Tashkent");
    private static final Duration TEASER_CUTOFF_BEFORE_ANNOUNCE = Duration.ofMinutes(10);
    private static final Duration ANNOUNCE_GRACE = Duration.ofHours(6);
    private static final DateTimeFormatter ANNOUNCE_TIME_FORMAT = DateTimeFormatter.ofPattern("HH:mm");
    private static final long PACE_MILLIS = 50; // ~20 messages/s
    private static final int ANNOUNCE_CAPTION_MAX = 1024;

    private final JdbcTemplate jdbcTemplate;
    private final UserProfiles userProfiles;
    private final TelegramGateway gateway;
    private final TelegramBotProperties telegramBotProperties;
    private final BroadcastProperties properties;
    private final Clock clock;

    BroadcastService(
            JdbcTemplate jdbcTemplate,
            UserProfiles userProfiles,
            TelegramGateway gateway,
            TelegramBotProperties telegramBotProperties,
            BroadcastProperties properties,
            Clock clock) {
        this.jdbcTemplate = jdbcTemplate;
        this.userProfiles = userProfiles;
        this.gateway = gateway;
        this.telegramBotProperties = telegramBotProperties;
        this.properties = properties;
        this.clock = clock;
    }

    void tick() {
        if (!properties.enabled()) {
            return;
        }
        Instant now = Instant.now(clock);
        Instant teaserAt = toInstant(properties.teaserAt());
        Instant announceAt = toInstant(properties.announceAt());

        boolean announceDueOrSent = !now.isBefore(announceAt) || "SENT".equals(statusOf("announce"));
        if (announceDueOrSent) {
            markSkippedUnlessSent("teaser");
        } else {
            processBroadcast("teaser", teaserAt, announceAt.minus(TEASER_CUTOFF_BEFORE_ANNOUNCE), now);
        }
        processBroadcast("announce", announceAt, announceAt.plus(ANNOUNCE_GRACE), now);
    }

    /** Owner-only: sends both messages to the owner, in the owner's own language. Writes
     * nothing to broadcast_delivery -- this is a dry run, not a real send. */
    void handleTest(long chatId, Long senderTelegramId, String language) {
        if (!isOwner(senderTelegramId)) {
            return;
        }
        sendOne("teaser", chatId, language);
        sendOne("announce", chatId, language);
    }

    /** Owner-only: per broadcast key, its status and SENT/BLOCKED/FAILED delivery counts. */
    void handleStatus(long chatId, Long senderTelegramId) {
        if (!isOwner(senderTelegramId)) {
            return;
        }
        StringBuilder text = new StringBuilder();
        for (String key : List.of("teaser", "announce")) {
            text.append(key).append(": ").append(statusOf(key)).append('\n');
            for (String status : List.of("SENT", "BLOCKED", "FAILED")) {
                long count = deliveryCount(key, status);
                text.append("  ").append(status).append(": ").append(count).append('\n');
            }
        }
        gateway.sendMessage(chatId, text.toString().stripTrailing(), null);
    }

    private boolean isOwner(Long senderTelegramId) {
        Long ownerId = properties.ownerTelegramIdOrNull();
        return ownerId != null && senderTelegramId != null && ownerId.equals(senderTelegramId);
    }

    private void processBroadcast(String key, Instant scheduledAt, Instant deadline, Instant now) {
        String status = statusOf(key);
        if (status == null || "SENT".equals(status) || "SKIPPED".equals(status)) {
            return;
        }
        if (now.isBefore(scheduledAt)) {
            return;
        }
        if (now.isAfter(deadline)) {
            markSkipped(key);
            log.warn("Broadcast skipped: key={} reason=past-grace", key);
            return;
        }
        send(key);
    }

    private void send(String key) {
        markRunning(key);
        Set<UUID> excluded = excludedUsers(key);
        List<UserProfiles.UserSummary> users = userProfiles.findAllActive();
        int sent = 0;
        int skipped = 0;
        for (UserProfiles.UserSummary user : users) {
            if (user.telegramId() == null || excluded.contains(user.id())) {
                skipped++;
                continue;
            }
            String language = user.language() == null ? "uz" : user.language();
            BroadcastSendResult result = sendWithRetry(key, user.telegramId(), language);
            recordDelivery(key, user.id(), result);
            sent++;
            sleep(PACE_MILLIS);
        }
        markFinished(key);
        log.info("Broadcast finished: key={} attempted={} skipped={}", key, sent, skipped);
    }

    private BroadcastSendResult sendWithRetry(String key, long chatId, String language) {
        BroadcastSendResult result = sendOne(key, chatId, language);
        if (result.outcome() == BroadcastSendResult.Outcome.RATE_LIMITED) {
            sleep(Math.max(result.retryAfterSeconds(), 1) * 1000L);
            BroadcastSendResult retry = sendOne(key, chatId, language);
            return retry.outcome() == BroadcastSendResult.Outcome.RATE_LIMITED ? BroadcastSendResult.failed() : retry;
        }
        if (result.outcome() == BroadcastSendResult.Outcome.FAILED) {
            sleep(1000);
            BroadcastSendResult retry = sendOne(key, chatId, language);
            return retry.outcome() == BroadcastSendResult.Outcome.RATE_LIMITED ? BroadcastSendResult.failed() : retry;
        }
        return result;
    }

    private BroadcastSendResult sendOne(String key, long chatId, String language) {
        String announceTime = properties.announceAt().format(ANNOUNCE_TIME_FORMAT);
        if ("teaser".equals(key)) {
            return gateway.sendBroadcastMessage(chatId, BroadcastMessages.teaser(language, announceTime), null);
        }
        String text = BroadcastMessages.announce(language, announceTime);
        InlineKeyboardButton button = InlineKeyboardButton.builder()
                .text(BroadcastMessages.announceButtonLabel(language))
                .webApp(new WebAppInfo(telegramBotProperties.miniAppUrl()))
                .build();
        InlineKeyboardMarkup markup = new InlineKeyboardMarkup(List.of(new InlineKeyboardRow(button)));
        String fileId = videoFileId(language);
        if (fileId != null) {
            String caption = text.length() > ANNOUNCE_CAPTION_MAX ? text.substring(0, ANNOUNCE_CAPTION_MAX) : text;
            return gateway.sendBroadcastVideo(chatId, fileId, caption, markup);
        }
        return gateway.sendBroadcastMessage(chatId, text, markup);
    }

    private String videoFileId(String language) {
        return findBotAsset("guide_video_" + language).or(() -> findBotAsset("guide_video_uz")).orElse(null);
    }

    private Optional<String> findBotAsset(String key) {
        List<String> rows = jdbcTemplate.query(
                "select value from bot_asset where key = ?", (rs, rowNum) -> rs.getString("value"), key);
        return rows.stream().findFirst();
    }

    private Set<UUID> excludedUsers(String key) {
        return new HashSet<>(jdbcTemplate.query(
                "select distinct user_id from broadcast_delivery where broadcast_key = ? or status = 'BLOCKED'",
                (rs, rowNum) -> (UUID) rs.getObject("user_id"), key));
    }

    private void recordDelivery(String key, UUID userId, BroadcastSendResult result) {
        String status = switch (result.outcome()) {
            case SENT -> "SENT";
            case BLOCKED -> "BLOCKED";
            case RATE_LIMITED, FAILED -> "FAILED";
        };
        jdbcTemplate.update(
                "insert into broadcast_delivery(broadcast_key, user_id, status) values (?, ?, ?) "
                        + "on conflict (broadcast_key, user_id) do nothing",
                key, userId, status);
        if ("FAILED".equals(status)) {
            log.warn("Broadcast delivery failed: key={} userId={}", key, userId);
        }
    }

    private String statusOf(String key) {
        List<String> rows = jdbcTemplate.query(
                "select status from broadcast where key = ?", (rs, rowNum) -> rs.getString("status"), key);
        return rows.stream().findFirst().orElse(null);
    }

    private long deliveryCount(String key, String status) {
        Long count = jdbcTemplate.queryForObject(
                "select count(*) from broadcast_delivery where broadcast_key = ? and status = ?",
                Long.class, key, status);
        return count == null ? 0 : count;
    }

    private void markRunning(String key) {
        jdbcTemplate.update(
                "update broadcast set status = 'RUNNING', started_at = now() where key = ? and started_at is null", key);
    }

    private void markFinished(String key) {
        jdbcTemplate.update("update broadcast set status = 'SENT', finished_at = now() where key = ?", key);
    }

    private void markSkipped(String key) {
        jdbcTemplate.update(
                "update broadcast set status = 'SKIPPED', finished_at = now() where key = ? and status != 'SENT'", key);
    }

    private void markSkippedUnlessSent(String key) {
        String status = statusOf(key);
        if (status == null || "SENT".equals(status) || "SKIPPED".equals(status)) {
            return;
        }
        markSkipped(key);
    }

    private Instant toInstant(LocalDateTime localDateTime) {
        return localDateTime.atZone(TASHKENT).toInstant();
    }

    private void sleep(long millis) {
        try {
            Thread.sleep(millis);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
        }
    }

}
