import { isDatabaseConfigured, runQuery } from '../db.js';

type EnvSource = Record<string, string | undefined>;
let ready = false;

const statements = [
  `CREATE TABLE IF NOT EXISTS hunter_searches (
    id BIGSERIAL PRIMARY KEY,
    query TEXT NOT NULL,
    area TEXT,
    center_lat DOUBLE PRECISION,
    center_lng DOUBLE PRECISION,
    radius_m INTEGER,
    found INTEGER NOT NULL DEFAULT 0,
    added INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS hunter_businesses (
    id BIGSERIAL PRIMARY KEY,
    place_id TEXT UNIQUE,
    source TEXT NOT NULL DEFAULT 'google_places',
    name TEXT NOT NULL,
    category TEXT,
    primary_type TEXT,
    types JSONB,
    address TEXT,
    district TEXT,
    lat DOUBLE PRECISION,
    lng DOUBLE PRECISION,
    phone TEXT,
    website TEXT,
    google_maps_uri TEXT,
    rating NUMERIC(2,1),
    review_count INTEGER,
    business_status TEXT,
    price_level TEXT,
    instagram TEXT,
    email TEXT,
    contacts JSONB,
    audit JSONB,
    audited_at TIMESTAMPTZ,
    ig_stats JSONB,
    ig_checked_at TIMESTAMPTZ,
    details JSONB,
    details_fetched_at TIMESTAMPTZ,
    score INTEGER,
    score_reasons JSONB,
    channel TEXT,
    channel_reason TEXT,
    channel_explore BOOLEAN NOT NULL DEFAULT false,
    stage TEXT NOT NULL DEFAULT 'yeni',
    notes TEXT NOT NULL DEFAULT '',
    tags JSONB NOT NULL DEFAULT '[]'::jsonb,
    next_follow_up DATE,
    package_id TEXT,
    setup_fee INTEGER,
    monthly_fee INTEGER,
    demo_token TEXT UNIQUE,
    demo_config JSONB,
    demo_created_at TIMESTAMPTZ,
    demo_views INTEGER NOT NULL DEFAULT 0,
    demo_last_viewed_at TIMESTAMPTZ,
    optout_token TEXT UNIQUE,
    opted_out BOOLEAN NOT NULL DEFAULT false,
    opted_out_at TIMESTAMPTZ,
    search_id BIGINT REFERENCES hunter_searches(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_hunter_businesses_stage ON hunter_businesses (stage)`,
  `CREATE INDEX IF NOT EXISTS idx_hunter_businesses_score ON hunter_businesses (score DESC NULLS LAST)`,
  `CREATE INDEX IF NOT EXISTS idx_hunter_businesses_follow ON hunter_businesses (next_follow_up)`,
  `CREATE TABLE IF NOT EXISTS hunter_outreach (
    id BIGSERIAL PRIMARY KEY,
    business_id BIGINT NOT NULL REFERENCES hunter_businesses(id) ON DELETE CASCADE,
    channel TEXT NOT NULL,
    chosen_by TEXT NOT NULL DEFAULT 'kural',
    step INTEGER NOT NULL DEFAULT 1,
    subject TEXT,
    body TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'taslak',
    sent_at TIMESTAMPTZ,
    outcome TEXT,
    outcome_at TIMESTAMPTZ,
    sent_by TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_hunter_outreach_business ON hunter_outreach (business_id, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_hunter_outreach_sent ON hunter_outreach (sent_at DESC)`,
  `CREATE TABLE IF NOT EXISTS hunter_activity (
    id BIGSERIAL PRIMARY KEY,
    business_id BIGINT REFERENCES hunter_businesses(id) ON DELETE CASCADE,
    kind TEXT NOT NULL,
    detail JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_hunter_activity_business ON hunter_activity (business_id, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS hunter_suppression (
    id BIGSERIAL PRIMARY KEY,
    business_id BIGINT REFERENCES hunter_businesses(id) ON DELETE SET NULL,
    email TEXT,
    instagram TEXT,
    phone TEXT,
    place_id TEXT,
    reason TEXT NOT NULL DEFAULT 'ret',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_hunter_suppression_email ON hunter_suppression (lower(email))`,
  `CREATE INDEX IF NOT EXISTS idx_hunter_suppression_ig ON hunter_suppression (lower(instagram))`,
  `CREATE INDEX IF NOT EXISTS idx_hunter_suppression_place ON hunter_suppression (place_id)`,
  `CREATE TABLE IF NOT EXISTS hunter_stage_changes (
    id BIGSERIAL PRIMARY KEY,
    batch_id TEXT NOT NULL,
    business_id BIGINT NOT NULL REFERENCES hunter_businesses(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    from_stage TEXT NOT NULL,
    to_stage TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    undone_at TIMESTAMPTZ
  )`,
  `CREATE INDEX IF NOT EXISTS idx_hunter_stage_changes_batch ON hunter_stage_changes (batch_id)`,
  `CREATE INDEX IF NOT EXISTS idx_hunter_stage_changes_created ON hunter_stage_changes (created_at DESC)`,
  `ALTER TABLE hunter_businesses ADD COLUMN IF NOT EXISTS demo_assets JSONB`,
  `ALTER TABLE hunter_businesses ADD COLUMN IF NOT EXISTS demo_alert_at TIMESTAMPTZ`,
  `ALTER TABLE hunter_businesses ADD COLUMN IF NOT EXISTS demo_alert_seen BOOLEAN NOT NULL DEFAULT true`,
  `ALTER TABLE hunter_businesses ADD COLUMN IF NOT EXISTS merged_into BIGINT`,
  `CREATE INDEX IF NOT EXISTS idx_hunter_businesses_merged ON hunter_businesses (merged_into)`,
  `CREATE TABLE IF NOT EXISTS hunter_merges (
    id BIGSERIAL PRIMARY KEY,
    keep_id BIGINT NOT NULL REFERENCES hunter_businesses(id) ON DELETE CASCADE,
    drop_id BIGINT NOT NULL REFERENCES hunter_businesses(id) ON DELETE CASCADE,
    keep_before JSONB NOT NULL,
    moved JSONB NOT NULL,
    auto BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    undone_at TIMESTAMPTZ
  )`,
  `ALTER TABLE hunter_businesses ADD COLUMN IF NOT EXISTS deep_search JSONB`,
  `ALTER TABLE hunter_businesses ADD COLUMN IF NOT EXISTS deep_searched_at TIMESTAMPTZ`,
  `CREATE TABLE IF NOT EXISTS hunter_media (
    id BIGSERIAL PRIMARY KEY,
    business_id BIGINT NOT NULL REFERENCES hunter_businesses(id) ON DELETE CASCADE,
    kind TEXT NOT NULL,
    source TEXT NOT NULL,
    mime TEXT NOT NULL,
    w INTEGER,
    h INTEGER,
    bytes BYTEA NOT NULL,
    link TEXT,
    position INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_hunter_media_business ON hunter_media (business_id)`,
  `CREATE TABLE IF NOT EXISTS hunter_usage (
    day DATE NOT NULL,
    kind TEXT NOT NULL,
    count INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (day, kind)
  )`,
];

export async function ensureHunterSchema(env: EnvSource) {
  if (ready) {
    return;
  }
  if (!isDatabaseConfigured(env)) {
    throw new Error('DATABASE_URL_MISSING');
  }
  for (const statement of statements) {
    await runQuery(env, statement);
  }
  ready = true;
}

/** Ücretli API çağrılarını gün bazında sayar; sınır aşılırsa hata verir. */
export async function countUsage(env: EnvSource, kind: string, amount: number, dailyLimit: number) {
  const rows = await runQuery(
    env,
    `INSERT INTO hunter_usage (day, kind, count) VALUES ((NOW() AT TIME ZONE 'Europe/Istanbul')::date, $1, $2)
     ON CONFLICT (day, kind) DO UPDATE SET count = hunter_usage.count + EXCLUDED.count
     RETURNING count`,
    [kind, amount],
  );
  const total = Number(rows[0]?.count ?? 0);
  if (dailyLimit > 0 && total > dailyLimit) {
    await runQuery(
      env,
      `UPDATE hunter_usage SET count = count - $2 WHERE day = (NOW() AT TIME ZONE 'Europe/Istanbul')::date AND kind = $1`,
      [kind, amount],
    );
    throw new Error(`Günlük ${kind} sınırına ulaşıldı (${dailyLimit}). Ayarlardan artırabilirsiniz.`);
  }
  return total;
}
