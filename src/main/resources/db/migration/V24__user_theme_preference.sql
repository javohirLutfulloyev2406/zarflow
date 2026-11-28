-- Mini App theme preference (Auto/Light/Dark), docs/PRD.md §9 decisions log.

ALTER TABLE users
    ADD COLUMN theme_preference VARCHAR(5) NOT NULL DEFAULT 'AUTO'
        CHECK (theme_preference IN ('AUTO', 'LIGHT', 'DARK'));