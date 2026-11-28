const botUsername = import.meta.env.VITE_BOT_USERNAME;

export function OutsideTelegramScreen() {
  const botLink = botUsername ? `https://t.me/${botUsername}` : undefined;

  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 bg-surface px-6 text-center text-fg">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-selected">
        <span className="font-heading text-2xl font-bold text-accent-fg">Z</span>
      </div>
      <p className="font-heading text-lg font-semibold">ZarFlow</p>
      <p className="text-sm text-muted">Ilovani Telegram orqali oching.</p>
      {botLink ? (
        <a
          href={botLink}
          className="rounded-full bg-selected px-5 py-2 text-sm font-medium text-on-selected"
        >
          Botni ochish
        </a>
      ) : null}
    </div>
  );
}
