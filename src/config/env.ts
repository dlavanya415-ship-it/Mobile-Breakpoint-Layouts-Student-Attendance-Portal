export interface PortalEnvConfig {
  readonly datasetSize: number;
  readonly pageSize: number;
  readonly maxQueryLength: number;
  readonly seedBudgetMs: number;
  readonly queryBudgetMs: number;
  readonly termLabel: string;
}

const DEFAULT_ENV_CONFIG: PortalEnvConfig = Object.freeze({
  datasetSize: 55_000,
  pageSize: 24,
  maxQueryLength: 64,
  seedBudgetMs: 1500,
  queryBudgetMs: 50,
  termLabel: 'Fall Term 2026',
});

function parseBoundedInt(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number
): number {
  if (raw === undefined || raw.trim() === '') {
    return fallback;
  }
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, parsed));
}

function parseBoundedFloat(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number
): number {
  if (raw === undefined || raw.trim() === '') {
    return fallback;
  }
  const parsed = Number.parseFloat(raw);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, parsed));
}

function sanitizeLabel(raw: string | undefined, fallback: string): string {
  if (typeof raw !== 'string') {
    return fallback;
  }
  // Strip ASCII control characters and enforce a safe maximum length.
  const cleaned = raw.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 48);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function loadEnvConfig(
  source: Partial<Record<string, string | undefined>> = import.meta.env ?? {}
): PortalEnvConfig {
  return Object.freeze({
    datasetSize: parseBoundedInt(source.VITE_DATASET_SIZE, DEFAULT_ENV_CONFIG.datasetSize, 1, 250_000),
    pageSize: parseBoundedInt(source.VITE_PAGE_SIZE, DEFAULT_ENV_CONFIG.pageSize, 4, 120),
    maxQueryLength: parseBoundedInt(
      source.VITE_MAX_QUERY_LENGTH,
      DEFAULT_ENV_CONFIG.maxQueryLength,
      8,
      256
    ),
    seedBudgetMs: parseBoundedFloat(
      source.VITE_SEED_BUDGET_MS,
      DEFAULT_ENV_CONFIG.seedBudgetMs,
      50,
      30_000
    ),
    queryBudgetMs: parseBoundedFloat(
      source.VITE_QUERY_BUDGET_MS,
      DEFAULT_ENV_CONFIG.queryBudgetMs,
      5,
      5_000
    ),
    termLabel: sanitizeLabel(source.VITE_TERM_LABEL, DEFAULT_ENV_CONFIG.termLabel),
  });
}

export const ENV_CONFIG: PortalEnvConfig = loadEnvConfig();
