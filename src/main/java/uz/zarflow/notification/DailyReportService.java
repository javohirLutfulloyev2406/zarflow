package uz.zarflow.notification;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import uz.zarflow.category.Categories;
import uz.zarflow.habit.AchievementCode;
import uz.zarflow.habit.Habits;
import uz.zarflow.insight.Insights;
import uz.zarflow.shared.exception.NotFoundException;
import uz.zarflow.telegram.BotNotifications;
import uz.zarflow.transaction.Transactions;
import uz.zarflow.user.UserProfiles;

@Service
class DailyReportService {

    private final UserProfiles userProfiles;
    private final NotificationSettingsRepository settingsRepository;
    private final Transactions transactions;
    private final Categories categories;
    private final Insights insights;
    private final Habits habits;
    private final WeeklyReportService weeklyReportService;
    private final BotNotifications botNotifications;
    private final Clock clock;

    DailyReportService(
            UserProfiles userProfiles,
            NotificationSettingsRepository settingsRepository,
            Transactions transactions,
            Categories categories,
            Insights insights,
            Habits habits,
            WeeklyReportService weeklyReportService,
            BotNotifications botNotifications,
            Clock clock) {
        this.userProfiles = userProfiles;
        this.settingsRepository = settingsRepository;
        this.transactions = transactions;
        this.categories = categories;
        this.insights = insights;
        this.habits = habits;
        this.weeklyReportService = weeklyReportService;
        this.botNotifications = botNotifications;
        this.clock = clock;
    }

    /** Called every minute by {@link DailyReportScheduler}, guarded by ShedLock against overlap.
     * Public: proxy-based {@code @Transactional} AOP only intercepts public methods -- without
     * this, {@code markSent} below would silently never persist, and the report would resend
     * on every tick instead of once a day. */
    @Transactional
    public void runDueReports() {
        for (UserProfiles.UserSummary user : userProfiles.findAllActive()) {
            if (user.telegramId() == null) {
                continue;
            }
            processUser(user);
        }
    }

    private void processUser(UserProfiles.UserSummary user) {
        ZoneId zone = user.timezone();
        LocalDate today = LocalDate.now(clock.withZone(zone));
        LocalTime nowLocal = LocalTime.now(clock.withZone(zone));

        NotificationSettings settings = settingsRepository.findById(user.id()).orElse(null);
        boolean enabled = settings == null || settings.isDailyReportEnabled();
        LocalTime reportTime = settings == null ? LocalTime.of(21, 0) : settings.getDailyReportTime();
        LocalDate lastSent = settings == null ? null : settings.getLastDailyReportOn();

        if (!enabled || nowLocal.isBefore(reportTime) || (lastSent != null && !lastSent.isBefore(today))) {
            return;
        }

        boolean weeklyEnabled = settings == null || settings.isWeeklyReport();
        sendDue(user, zone, today, weeklyEnabled);

        NotificationSettings toSave = settings == null ? new NotificationSettings(user.id()) : settings;
        toSave.markSent(today);
        settingsRepository.save(toSave);
    }

    /** For the local-only "send my report now" dev endpoint -- ignores the time-of-day/already-sent
     * gate. {@code asOfDateOrNull} lets the endpoint rehearse any date; {@code null} means "today". */
    @Transactional
    public void sendNow(UUID userId, LocalDate asOfDateOrNull) {
        UserProfiles.UserSummary user = userProfiles.find(userId).orElseThrow(() -> new NotFoundException("user.not_found"));
        ZoneId zone = user.timezone();
        LocalDate date = asOfDateOrNull != null ? asOfDateOrNull : LocalDate.now(clock.withZone(zone));
        sendDue(user, zone, date, true);
    }

    /** Insight evaluation and achievement checks run every time regardless of report type --
     * only the report content itself swaps to the weekly digest on Sundays. */
    private void sendDue(UserProfiles.UserSummary user, ZoneId zone, LocalDate today, boolean weeklyEnabled) {
        insights.evaluateAndStore(user.id(), today);
        announceNewAchievements(user);

        if (weeklyEnabled && today.getDayOfWeek() == DayOfWeek.SUNDAY) {
            weeklyReportService.sendWeekly(user, zone, today);
            return;
        }
        sendReport(user, zone, today);
    }

    private void announceNewAchievements(UserProfiles.UserSummary user) {
        List<AchievementCode> unlocked = habits.recomputeAndUnlockAchievements(user.id());
        for (AchievementCode code : unlocked) {
            botNotifications.sendAchievementUnlocked(user.telegramId(), user.language(), code);
        }
    }

    private void sendReport(UserProfiles.UserSummary user, ZoneId zone, LocalDate date) {
        Locale locale = Locale.of(user.language());
        Transactions.DailyDigest digest = transactions.dailyDigest(user.id(), zone, date);
        String insightLine = insights.takeTopUnsentForBot(user.id(), locale).map(Insights.RenderedInsight::text).orElse(null);
        int streakDays = habits.getSummary(user.id()).currentStreak();

        if (digest.txCount() == 0) {
            botNotifications.sendDailyReportNoActivity(user.telegramId(), user.language(), insightLine, streakDays);
            return;
        }
        String topLabel = topCategoryLabel(user.id(), digest.topCategoryId(), locale);
        botNotifications.sendDailyReportWithActivity(user.telegramId(), user.language(), new BotNotifications.DailyReportActivity(
                date, digest.income(), digest.expense(), topLabel, digest.topCategoryAmount(), insightLine, streakDays));
    }

    private String topCategoryLabel(UUID userId, UUID categoryId, Locale locale) {
        if (categoryId == null) {
            return null;
        }
        List<Categories.CategoryView> views = categories.listForUser(userId);
        String language = locale.getLanguage();
        return views.stream()
                .filter(c -> c.id().equals(categoryId)).findFirst()
                .map(c -> "ru".equals(language) ? c.nameRu() : "en".equals(language) ? c.nameEn() : c.nameUz())
                .orElse(null);
    }

}
