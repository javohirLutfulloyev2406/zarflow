-- Add English category names (docs/PRD.md §9 decisions log). Categories are seeded-only --
-- no user-created rows exist yet (see Categories/CategoryRepository) -- so every row can be
-- backfilled and the column made NOT NULL in the same migration.

ALTER TABLE categories ADD COLUMN name_en VARCHAR(60);

UPDATE categories SET name_en = CASE code
    WHEN 'food'       THEN 'Groceries'
    WHEN 'cafe'       THEN 'Cafes & Restaurants'
    WHEN 'transport'  THEN 'Transport'
    WHEN 'home'       THEN 'Housing & Utilities'
    WHEN 'telecom'    THEN 'Communication & Internet'
    WHEN 'shopping'   THEN 'Shopping'
    WHEN 'health'     THEN 'Health'
    WHEN 'education'  THEN 'Education'
    WHEN 'fun'        THEN 'Entertainment'
    WHEN 'family'     THEN 'Family'
    WHEN 'care'       THEN 'Personal Care'
    WHEN 'gifts'      THEN 'Gifts'
    WHEN 'subs'       THEN 'Subscriptions'
    WHEN 'interest'   THEN 'Loan Interest'
    WHEN 'other_exp'  THEN 'Other'
    WHEN 'salary'     THEN 'Salary'
    WHEN 'advance'    THEN 'Advance'
    WHEN 'bonus'      THEN 'Bonus'
    WHEN 'freelance'  THEN 'Freelance'
    WHEN 'business'   THEN 'Business'
    WHEN 'gift_in'    THEN 'Gift'
    WHEN 'refund'     THEN 'Refund'
    WHEN 'other_inc'  THEN 'Other'
    WHEN 'tuzatish_exp' THEN 'Correction'
    WHEN 'tuzatish_inc' THEN 'Correction'
END;

ALTER TABLE categories ALTER COLUMN name_en SET NOT NULL;
