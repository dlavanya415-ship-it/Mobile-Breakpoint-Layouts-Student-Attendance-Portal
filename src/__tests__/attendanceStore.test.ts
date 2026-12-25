import { beforeAll, describe, expect, it } from 'vitest';
import { ENV_CONFIG, loadEnvConfig } from '../config/env';
import {
  AttendanceStore,
  escapeCsvCell,
  sanitizeNote,
  sanitizeQuery,
} from '../data/attendanceStore';

describe('env config loader', () => {
  it('binds explicit VITE_* values safely', () => {
    const cfg = loadEnvConfig({
      VITE_DATASET_SIZE: '55000',
      VITE_PAGE_SIZE: '24',
      VITE_MAX_QUERY_LENGTH: '64',
      VITE_SEED_BUDGET_MS: '1500',
      VITE_QUERY_BUDGET_MS: '50',
      VITE_TERM_LABEL: 'Spring\u0000 2027',
    });

    expect(cfg.datasetSize).toBe(55_000);
    expect(cfg.pageSize).toBe(24);
    expect(cfg.maxQueryLength).toBe(64);
    expect(cfg.seedBudgetMs).toBe(1500);
    expect(cfg.queryBudgetMs).toBe(50);
    expect(cfg.termLabel).toBe('Spring 2027');
  });

  it('falls back safely on invalid or out-of-range values', () => {
    const cfg = loadEnvConfig({
      VITE_DATASET_SIZE: 'not-a-number',
      VITE_PAGE_SIZE: '0',
      VITE_MAX_QUERY_LENGTH: '99999',
    });

    expect(cfg.datasetSize).toBe(55_000);
    expect(cfg.pageSize).toBe(4);
    expect(cfg.maxQueryLength).toBe(256);
  });
});

describe('input sanitization and CSV escaping', () => {
  it('strips ASCII control characters and collapses whitespace', () => {
    expect(sanitizeQuery('\u0000  Priya\t\n\r\u0007  Patel \u001f\u007f ', 64)).toBe('Priya Patel');
  });

  it('enforces max query length strictly', () => {
    const longInput = 'a'.repeat(120);
    expect(sanitizeQuery(longInput, 64)).toHaveLength(64);
    expect(sanitizeQuery(longInput, 16)).toHaveLength(16);
  });

  it('sanitizes instructor notes safely', () => {
    expect(sanitizeNote('Medical\u0000\nexcuse\tverified', 180)).toBe('Medical excuse verified');
  });

  it('neutralizes CSV formula injection prefixes and quotes RFC 4180 values', () => {
    expect(escapeCsvCell('=CMD("calc")')).toBe(`"'=CMD(""calc"")"`);
    expect(escapeCsvCell('+1-800-555-0100')).toBe("'+1-800-555-0100");
    expect(escapeCsvCell('-20')).toBe("'-20");
    expect(escapeCsvCell('@SUM(A1:A2)')).toBe("'@SUM(A1:A2)");
    expect(escapeCsvCell('Patel, Priya')).toBe('"Patel, Priya"');
    expect(escapeCsvCell('Normal text')).toBe('Normal text');
  });
});

describe('AttendanceStore (55,000 records)', () => {
  let store: AttendanceStore;

  beforeAll(() => {
    store = new AttendanceStore({
      datasetSize: ENV_CONFIG.datasetSize,
      maxQueryLength: ENV_CONFIG.maxQueryLength,
      defaultPageSize: ENV_CONFIG.pageSize,
      seed: 20261225,
    });
  });

  it('seeds exactly 55,000 records within the configured seedMs budget', () => {
    const summary = store.getSummary();
    expect(store.datasetSize).toBe(55_000);
    expect(summary.total).toBe(55_000);
    expect(summary.present + summary.late + summary.absent + summary.excused).toBe(55_000);
    expect(store.seedMs).toBeGreaterThanOrEqual(0);
    expect(store.seedMs).toBeLessThanOrEqual(ENV_CONFIG.seedBudgetMs);
  });

  it('is deterministic for identical seeds', () => {
    const clone = new AttendanceStore({ datasetSize: 500, seed: 42 });
    const other = new AttendanceStore({ datasetSize: 500, seed: 42 });
    expect(clone.query({ page: 1, pageSize: 10 }).items).toEqual(
      other.query({ page: 1, pageSize: 10 }).items
    );
  });

  it('executes unfiltered, filtered, and multi-term queries within queryMs budget', () => {
    const unfiltered = store.query({ page: 1, pageSize: 24 });
    expect(unfiltered.totalMatches).toBe(55_000);
    expect(unfiltered.items).toHaveLength(24);
    expect(unfiltered.queryMs).toBeLessThanOrEqual(ENV_CONFIG.queryBudgetMs);

    const byStatus = store.query({ status: 'absent', page: 1, pageSize: 24 });
    expect(byStatus.totalMatches).toBe(store.getSummary().absent);
    expect(byStatus.items.every((r) => r.status === 'absent')).toBe(true);
    expect(byStatus.queryMs).toBeLessThanOrEqual(ENV_CONFIG.queryBudgetMs);

    const byDeptAndTerm = store.query({
      department: 'Computer Science',
      query: 'CS 242',
      page: 1,
      pageSize: 24,
    });
    expect(byDeptAndTerm.totalMatches).toBeGreaterThan(0);
    expect(
      byDeptAndTerm.items.every((r) => {
        const hay = `${r.studentName} ${r.studentId} ${r.courseCode} ${r.courseTitle} ${r.department} ${r.room} ${r.date}`.toLowerCase();
        return hay.includes('cs') && hay.includes('242');
      })
    ).toBe(true);
    expect(byDeptAndTerm.queryMs).toBeLessThanOrEqual(ENV_CONFIG.queryBudgetMs);

    const byCourseTitle = store.query({
      department: 'Computer Science',
      query: 'Data Structures',
      page: 1,
      pageSize: 24,
    });
    expect(byCourseTitle.totalMatches).toBeGreaterThan(0);
    expect(byCourseTitle.items.every((r) => r.courseCode === 'CS 242')).toBe(true);
    expect(byCourseTitle.queryMs).toBeLessThanOrEqual(ENV_CONFIG.queryBudgetMs);
  });

  it('treats regex and HTML metacharacters as harmless literal text', () => {
    const res = store.query({ query: '<script>.*+?^${}()|[]\\</script>' });
    expect(res.totalMatches).toBe(0);
    expect(res.items).toEqual([]);
    expect(res.totalPages).toBe(1);
    expect(res.page).toBe(1);
  });

  it('clamps pagination bounds on edge-case page numbers', () => {
    const zeroPage = store.query({ page: 0, pageSize: 24 });
    expect(zeroPage.page).toBe(1);

    const negPage = store.query({ page: -42, pageSize: 24 });
    expect(negPage.page).toBe(1);

    const overPage = store.query({ page: 999_999, pageSize: 24 });
    expect(overPage.page).toBe(overPage.totalPages);
    expect(overPage.items.length).toBeGreaterThan(0);
    expect(overPage.items.length).toBeLessThanOrEqual(24);
  });

  it('filters flagged (absent + late) records accurately', () => {
    const summary = store.getSummary();
    const flagged = store.query({ status: 'flagged', page: 1, pageSize: 24 });
    expect(flagged.totalMatches).toBe(summary.absent + summary.late);
    expect(flagged.items.every((r) => r.status === 'absent' || r.status === 'late')).toBe(true);
  });

  it('updates summary counters atomically when modifying a record status and sanitizes notes', () => {
    const target = store.getRecordById(1)!;
    const originalStatus = target.status;
    const originalNote = target.note;
    const before = store.getSummary();

    const nextStatus = originalStatus === 'present' ? 'absent' : 'present';
    const updated = store.updateRecord(target.id, nextStatus, 'Updated\u0000\tby test');

    expect(updated?.status).toBe(nextStatus);
    expect(updated?.note).toBe('Updated by test');

    const after = store.getSummary();
    expect(after[originalStatus]).toBe(before[originalStatus] - 1);
    expect(after[nextStatus]).toBe(before[nextStatus] + 1);

    // Restore original state so subsequent tests remain deterministic.
    store.updateRecord(target.id, originalStatus, originalNote);
  });

  it('reports consistent department summaries totaling 55,000 records', () => {
    const depts = store.getDepartmentSummaries();
    const sum = depts.reduce((acc, d) => acc + d.total, 0);
    expect(sum).toBe(55_000);
  });

  it('exports header plus capped CSV rows safely', () => {
    const csv = store.exportCsv({ status: 'present' }, 10);
    const lines = csv.split('\n');
    expect(lines).toHaveLength(11);
    expect(lines[0]).toContain('Student ID,Student Name,Department');
  });
});
