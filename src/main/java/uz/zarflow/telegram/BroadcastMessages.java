package uz.zarflow.telegram;

/**
 * Text for the one-time scheduled launch broadcast (docs/PRD.md §9 decisions log). Deliberately
 * not in messages.properties -- this is a one-off announcement, not steady-state bot copy.
 */
final class BroadcastMessages {

    private BroadcastMessages() {
    }

    static String teaser(String language, String announceTime) {
        return switch (normalize(language)) {
            case "ru" -> """
                    🍲 Воскресенье, обеденное время… а ZarFlow не отдыхает!

                    В %s покажем вам 4 новинки.
                    Подсказка: 🌍 🌓 🎬 💬

                    Пусть плов не остынет, а кошельку пока не говорите — пусть тоже удивится 😄""".formatted(announceTime);
            case "en" -> """
                    🍲 Sunday, lunchtime… and ZarFlow isn't taking a day off!

                    At %s we'll show you 4 new things.
                    Hint: 🌍 🌓 🎬 💬

                    Don't let your lunch get cold, and don't tell your wallet yet — let it be surprised too 😄""".formatted(announceTime);
            default -> """
                    🍲 Yakshanba, tushlik payti… ZarFlow esa dam olmayapti!

                    %s da sizga 4 ta yangilikni ko'rsatamiz.
                    Ishora: 🌍 🌓 🎬 💬

                    Oshingiz sovib qolmasin, hamyoningizga esa hozircha aytmang — ajablanib qolishi mumkin 😄""".formatted(announceTime);
        };
    }

    static String announce(String language, String announceTime) {
        return switch (normalize(language)) {
            case "ru" -> """
                    🎉 %s — ZarFlow обновился! (И в выходной работаем 😄)

                    Мы никогда не устанем радовать вас новостями (а ваш кошелёк пусть не устаёт от вас 😄). Что нового:

                    🌍 3 языка: O'zbekcha, Русский, English
                    🌓 3 темы: Авто, Светлая, Тёмная
                    🎬 Руководство на 2 минуты (это самое видео!)
                    💬 Предложения и отзывы: пишите создателю напрямую

                    Отдыхайте, а остальное оставьте ZarFlow 💚""".formatted(announceTime);
            case "en" -> """
                    🎉 %s — ZarFlow is updated! (Working on a day off, too 😄)

                    We never get tired of bringing you news (and may your wallet never get tired of you 😄). What's new:

                    🌍 3 languages: O'zbekcha, Русский, English
                    🌓 3 themes: Auto, Light, Dark
                    🎬 A 2-minute guide (this very video!)
                    💬 Suggestions & feedback: message the creator directly

                    Enjoy your day off and leave the rest to ZarFlow 💚""".formatted(announceTime);
            default -> """
                    🎉 %s — ZarFlow yangilandi! (Dam olish kunida ham ishlayapmiz 😄)

                    Biz sizga yangiliklar taqdim qilishdan hech charchamaymiz (hamyoningiz esa sizdan charchamasin 😄). Mana yangiliklar:

                    🌍 3 tilda: O'zbekcha, Русский, English
                    🌓 3 xil mavzu: Avtomatik, Kunduzgi, Tungi
                    🎬 2 daqiqalik qo'llanma (aynan shu video!)
                    💬 Taklif va feedback: yaratuvchiga to'g'ridan-to'g'ri yozing

                    Yaxshi dam oling, qolganini ZarFlow'ga qo'yib bering 💚""".formatted(announceTime);
        };
    }

    static String announceButtonLabel(String language) {
        return switch (normalize(language)) {
            case "ru" -> "Смотреть";
            case "en" -> "Open";
            default -> "Ko'rish";
        };
    }

    private static String normalize(String language) {
        return "ru".equals(language) || "en".equals(language) ? language : "uz";
    }

}
