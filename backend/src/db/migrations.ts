// Cada migração roda uma única vez, em ordem. Para mudar o banco, ADICIONE uma nova
// migração no fim da lista (nunca edite uma já aplicada).
export const migrations: { version: number; sql: string }[] = [
  {
    version: 1,
    sql: `
      CREATE TABLE users (
        id            TEXT PRIMARY KEY,
        name          TEXT NOT NULL,
        email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
        password_hash TEXT NOT NULL,
        created_at    TEXT NOT NULL
      );

      CREATE TABLE medicines (
        id         TEXT PRIMARY KEY,
        user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name       TEXT NOT NULL,
        dose       TEXT NOT NULL,
        time       TEXT NOT NULL,            -- "HH:MM"
        notes      TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX idx_medicines_user ON medicines(user_id);

      -- Uma linha por remédio por dia em que foi tomado.
      CREATE TABLE doses (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        medicine_id TEXT NOT NULL REFERENCES medicines(id) ON DELETE CASCADE,
        taken_on    TEXT NOT NULL,           -- "AAAA-MM-DD"
        taken_at    TEXT NOT NULL,           -- instante do registro (ISO)
        UNIQUE (medicine_id, taken_on)
      );

      -- Guardamos só o HASH do refresh token (se o banco vazar, os tokens não servem).
      CREATE TABLE refresh_tokens (
        id         TEXT PRIMARY KEY,
        user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token_hash TEXT NOT NULL UNIQUE,
        expires_at TEXT NOT NULL,
        revoked_at TEXT,
        created_at TEXT NOT NULL
      );
      CREATE INDEX idx_refresh_user ON refresh_tokens(user_id);
    `,
  },
  {
    version: 2,
    sql: `
      -- Um registro por usuário por dia: respostas do check-up de bem-estar + medidas
      -- informadas manualmente. Tudo é opcional (NULL = não informado).
      CREATE TABLE health_days (
        user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        date       TEXT NOT NULL,            -- "AAAA-MM-DD"
        feeling    TEXT,
        sleep      TEXT,
        pain       TEXT,
        pain_where TEXT,
        appetite   TEXT,
        energy     TEXT,
        symptoms   TEXT NOT NULL DEFAULT '[]', -- lista JSON
        notes      TEXT NOT NULL DEFAULT '',   -- texto livre (digitado ou ditado)
        systolic   INTEGER,
        diastolic  INTEGER,
        pulse      INTEGER,
        water_cups INTEGER,
        weight_kg  REAL,
        checkup_at TEXT,                      -- quando o check-up foi concluído
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (user_id, date)
      );
    `,
  },
  {
    version: 3,
    sql: `
      -- Contatos cadastrados pelo próprio usuário (família, médico, vizinhos...).
      CREATE TABLE contacts (
        id         TEXT PRIMARY KEY,
        user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name       TEXT NOT NULL,
        phone      TEXT NOT NULL,            -- só dígitos, com DDD (10 ou 11)
        kind       TEXT NOT NULL,            -- familia | medico | vizinho | outro
        notes      TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX idx_contacts_user ON contacts(user_id);
    `,
  },
];
