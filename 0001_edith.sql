CREATE TABLE edith_access (
 owner text PRIMARY KEY NOT NULL,
 telegram_id text NOT NULL UNIQUE,
 key_hash text NOT NULL UNIQUE
);
