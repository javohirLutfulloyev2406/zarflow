-- Scheduled launch broadcast (docs/PRD.md §9 decisions log): a one-time teaser + announcement
-- sent to every active user, in their own language. State lives here so a restart never
-- double-sends -- see BroadcastService.

CREATE TABLE broadcast (
    key         VARCHAR(32) PRIMARY KEY,
    status      VARCHAR(12) NOT NULL CHECK (status IN ('PENDING', 'RUNNING', 'SENT', 'SKIPPED')),
    started_at  TIMESTAMPTZ,
    finished_at TIMESTAMPTZ
);

INSERT INTO broadcast (key, status) VALUES ('teaser', 'PENDING'), ('announce', 'PENDING');

CREATE TABLE broadcast_delivery (
    broadcast_key VARCHAR(32) NOT NULL REFERENCES broadcast (key),
    user_id       UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    status        VARCHAR(10) NOT NULL CHECK (status IN ('SENT', 'BLOCKED', 'FAILED')),
    sent_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (broadcast_key, user_id)
);

-- Generic small key/value store for cached Telegram file_ids (e.g. guide_video_uz) and similar
-- bot-side assets that are cheaper to resend by reference than to re-upload every time. Starts
-- empty -- the announce broadcast falls back to a plain text message until a row is added.
CREATE TABLE bot_asset (
    key        VARCHAR(64) PRIMARY KEY,
    value      TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
