CREATE TABLE IF NOT EXISTS departments (
    id              BIGSERIAL PRIMARY KEY,
    name            TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS departments_name_lower_uq
    ON departments (LOWER(name));

DELETE FROM users;

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS department_id INT REFERENCES departments(id) NOT NULL ON DELETE CASCADE;

CREATE TABLE IF NOT EXISTS clients (
    id              BIGSERIAL PRIMARY KEY,
    name            TEXT NOT NULL,
    total_value     NUMERIC NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS orders(
    id              BIGSERIAL PRIMARY KEY,
    client_id       BIGINT REFERENCES clients(id) ON DELETE CASCADE,
    user_id         BIGINT REFERENCES users(id) ON DELETE CASCADE
);