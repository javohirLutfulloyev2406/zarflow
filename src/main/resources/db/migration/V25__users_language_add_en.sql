-- Add English as a supported language (docs/PRD.md §9 decisions log).

ALTER TABLE users DROP CONSTRAINT users_language_check;

ALTER TABLE users
    ADD CONSTRAINT users_language_check CHECK (language IN ('uz', 'ru', 'en'));
