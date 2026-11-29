package uz.zarflow.telegram;

/**
 * Text for the one-time scheduled launch broadcast (docs/PRD.md §9 decisions log). Deliberately
 * not in messages.properties -- this is a one-off announcement, not steady-state bot copy.
 */
final class BroadcastMessages {

    private BroadcastMessages() {
    }

    static String teaser(String language) {
        return switch (normalize(language)) {
            case "ru" -> """
                    ☕ 07:07. Кофе ещё не выпили? А в ZarFlow уже что-то варится…

                    В 09:09 покажем вам 4 новинки.
                    Подсказка: 🌍 🌓 🎬 💬

                    Кошельку пока не говорите — пусть тоже удивится 😄""";
            case "en" -> """
                    ☕ 07:07. Haven't had your coffee yet? Something is already brewing in ZarFlow…

                    At 09:09 we'll show you 4 new things.
                    Hint: 🌍 🌓 🎬 💬

                    Don't tell your wallet yet — let it be surprised too 😄""";
            default -> """
                    ☕ 07:07. Hali kofe ichmadingizmi? ZarFlow'da esa allaqachon nimadir qaynayapti…

                    09:09 da sizga 4 ta yangilikni ko'rsatamiz.
                    Ishora: 🌍 🌓 🎬 💬

                    Hamyoningizga aytmang, ajablanib qolishi mumkin 😄""";
        };
    }

    static String announce(String language) {
        return switch (normalize(language)) {
            case "ru" -> """
                    🌅 09:09 — рассвет настал, ZarFlow обновился!

                    Мы никогда не устанем радовать вас новостями (а ваш кошелёк пусть не устаёт от вас 😄). Что нового:

                    🌍 3 языка: O'zbekcha, Русский, English
                    🌓 3 темы: Авто, Светлая, Тёмная
                    🎬 Руководство на 2 минуты (это самое видео!)
                    💬 Предложения и отзывы: пишите создателю напрямую

                    Встречайте рассвет вместе с нами 💚""";
            case "en" -> """
                    🌅 09:09 — dawn has come, ZarFlow is updated!

                    We never get tired of bringing you news (and may your wallet never get tired of you 😄). What's new:

                    🌍 3 languages: O'zbekcha, Русский, English
                    🌓 3 themes: Auto, Light, Dark
                    🎬 A 2-minute guide (this very video!)
                    💬 Suggestions & feedback: message the creator directly

                    Welcome the dawn with us 💚""";
            default -> """
                    🌅 09:09 — tong otdi, ZarFlow yangilandi!

                    Biz sizga yangiliklar taqdim qilishdan hech charchamaymiz (hamyoningiz esa sizdan charchamasin 😄). Mana yangiliklar:

                    🌍 3 tilda: O'zbekcha, Русский, English
                    🌓 3 xil mavzu: Avtomatik, Kunduzgi, Tungi
                    🎬 2 daqiqalik qo'llanma (aynan shu video!)
                    💬 Taklif va feedback: yaratuvchiga to'g'ridan-to'g'ri yozing

                    Tongni biz bilan qarshi oling 💚""";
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
