import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { ENV_CONFIG } from './config/env';
import {
  DEPARTMENTS,
  getAttendanceStore,
  sanitizeQuery,
  type AttendanceRecord,
  type AttendanceStatus,
  type SortOption,
  type StatusFilter,
} from './data/attendanceStore';
import { AttendanceCard } from './components/AttendanceCard';
import { DepartmentOverview } from './components/DepartmentOverview';
import { RecordDetailDrawer } from './components/RecordDetailDrawer';
import { useViewportInfo } from './hooks/useViewportInfo';

type ActiveView = 'attendance' | 'departments' | 'flagged';

const STATUS_TABS: readonly { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'present', label: 'Present' },
  { value: 'late', label: 'Late' },
  { value: 'absent', label: 'Absent' },
  { value: 'excused', label: 'Excused' },
];

const SORT_OPTIONS: readonly { value: SortOption; label: string }[] = [
  { value: 'date-desc', label: 'Newest first' },
  { value: 'date-asc', label: 'Oldest first' },
  { value: 'name-asc', label: 'Student name A–Z' },
  { value: 'rate-asc', label: 'Lowest term rate' },
  { value: 'rate-desc', label: 'Highest term rate' },
];

export default function App() {
  const store = useMemo(() => getAttendanceStore(), []);
  const viewport = useViewportInfo();

  const [view, setView] = useState<ActiveView>('attendance');
  const [rawQuery, setRawQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [sortOption, setSortOption] = useState<SortOption>('date-desc');
  const [page, setPage] = useState<number>(1);
  const [storeVersion, setStoreVersion] = useState<number>(0);
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);

  const showNotice = useCallback((message: string) => {
    setNotice(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setNotice(null);
      toastTimerRef.current = null;
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const effectiveStatus: StatusFilter = view === 'flagged' ? 'flagged' : statusFilter;

  const summary = useMemo(() => {
    void storeVersion;
    return store.getSummary();
  }, [store, storeVersion]);

  const departmentSummaries = useMemo(() => {
    void storeVersion;
    return store.getDepartmentSummaries();
  }, [store, storeVersion]);

  const queryResult = useMemo(() => {
    void storeVersion;
    return store.query({
      query: rawQuery,
      status: effectiveStatus,
      department: departmentFilter,
      sort: sortOption,
      page,
      pageSize: ENV_CONFIG.pageSize,
    });
  }, [store, storeVersion, rawQuery, effectiveStatus, departmentFilter, sortOption, page]);

  const sanitizedInputPreview = useMemo(
    () => sanitizeQuery(rawQuery, ENV_CONFIG.maxQueryLength),
    [rawQuery]
  );

  const wasSanitized =
    rawQuery.length > ENV_CONFIG.maxQueryLength || /[\u0000-\u001F\u007F]/.test(rawQuery);

  const hasActiveFilters =
    sanitizedInputPreview.length > 0 ||
    departmentFilter !== 'all' ||
    (view !== 'flagged' && statusFilter !== 'all') ||
    sortOption !== 'date-desc';

  const handleViewChange = (nextView: ActiveView) => {
    setView(nextView);
    setPage(1);
    if (nextView === 'attendance' && statusFilter === 'flagged') {
      setStatusFilter('all');
    }
  };

  const handleQueryChange = (value: string) => {
    // Allow brief overflow or pasted control characters to pass into the sanitizer cleanly.
    const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, '').slice(0, ENV_CONFIG.maxQueryLength);
    setRawQuery(cleaned);
    setPage(1);
  };

  const handleStatusSelect = (nextStatus: StatusFilter) => {
    if (view === 'flagged' || view === 'departments') {
      setView('attendance');
    }
    setStatusFilter(nextStatus);
    setPage(1);
  };

  const handleDepartmentSelect = (department: string) => {
    setDepartmentFilter(department);
    setView('attendance');
    setPage(1);
  };

  const handleResetFilters = () => {
    setRawQuery('');
    setStatusFilter('all');
    setDepartmentFilter('all');
    setSortOption('date-desc');
    setPage(1);
    if (view === 'flagged') {
      setView('attendance');
    }
  };

  const handleSaveRecord = (id: number, nextStatus: AttendanceStatus, nextNote: string) => {
    const updated = store.updateRecord(id, nextStatus, nextNote);
    if (updated) {
      setStoreVersion((v) => v + 1);
      setSelectedRecord(null);
      showNotice(`Saved ${updated.studentName} as ${updated.status}.`);
    }
  };

  const handleExportCsv = () => {
    try {
      const exportCap = 2500;
      const csv = store.exportCsv(
        {
          query: rawQuery,
          status: effectiveStatus,
          department: departmentFilter,
          sort: sortOption,
        },
        exportCap
      );
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `attendance-export-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      const exportedCount = Math.min(queryResult.totalMatches, exportCap);
      showNotice(`Exported ${exportedCount.toLocaleString()} records to CSV.`);
    } catch {
      showNotice('CSV export failed. Please try again.');
    }
  };

  const rangeStart = queryResult.totalMatches === 0 ? 0 : (queryResult.page - 1) * queryResult.pageSize + 1;
  const rangeEnd = Math.min(queryResult.totalMatches, queryResult.page * queryResult.pageSize);
  const seedWithinBudget = store.seedMs <= ENV_CONFIG.seedBudgetMs;
  const queryWithinBudget = queryResult.queryMs <= ENV_CONFIG.queryBudgetMs;

  const kpiCards: readonly {
    key: AttendanceStatus;
    label: string;
    value: number;
    percent: string;
    color: string;
  }[] = [
    {
      key: 'present',
      label: 'Present',
      value: summary.present,
      percent: `${((summary.present / Math.max(1, summary.total)) * 100).toFixed(1)}%`,
      color: 'var(--color-present)',
    },
    {
      key: 'late',
      label: 'Late',
      value: summary.late,
      percent: `${((summary.late / Math.max(1, summary.total)) * 100).toFixed(1)}%`,
      color: 'var(--color-late)',
    },
    {
      key: 'absent',
      label: 'Absent',
      value: summary.absent,
      percent: `${((summary.absent / Math.max(1, summary.total)) * 100).toFixed(1)}%`,
      color: 'var(--color-absent)',
    },
    {
      key: 'excused',
      label: 'Excused',
      value: summary.excused,
      percent: `${((summary.excused / Math.max(1, summary.total)) * 100).toFixed(1)}%`,
      color: 'var(--color-excused)',
    },
  ];

  return (
    <div className="min-h-dvh flex flex-col">
      <a href="#main-content" className="skip-link">
        Skip to attendance records
      </a>

      {/* Sticky Top Bar (56px height; 3-zone contract: wordmark — nav links — primary action) */}
      <header className="portal-header">
        <div className="portal-container portal-header-inner">
          <button
            type="button"
            onClick={() => handleViewChange('attendance')}
            className="touch-control text-lg font-bold tracking-tight whitespace-nowrap shrink-0 bg-transparent border-0 p-0 cursor-pointer flex items-center"
            style={{ color: 'var(--color-ink-primary)' }}
          >
            Rollcall
          </button>

          <nav className="portal-desktop-nav" aria-label="Primary navigation">
            <button
              type="button"
              className="nav-link-btn touch-control"
              aria-current={view === 'attendance' ? 'page' : undefined}
              onClick={() => handleViewChange('attendance')}
            >
              Attendance
            </button>
            <button
              type="button"
              className="nav-link-btn touch-control"
              aria-current={view === 'departments' ? 'page' : undefined}
              onClick={() => handleViewChange('departments')}
            >
              Departments
            </button>
            <button
              type="button"
              className="nav-link-btn touch-control"
              aria-current={view === 'flagged' ? 'page' : undefined}
              onClick={() => handleViewChange('flagged')}
            >
              Flagged
            </button>
          </nav>

          <button
            type="button"
            className="btn-primary touch-control"
            onClick={handleExportCsv}
          >
            <Download size={16} aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      </header>

      {/* Non-sticky mobile tab bar keeps total sticky chrome at 56px (well below 15% cap) */}
      <nav className="portal-mobile-nav portal-container" aria-label="Mobile view navigation">
        <button
          type="button"
          className="nav-link-btn touch-control"
          aria-current={view === 'attendance' ? 'page' : undefined}
          onClick={() => handleViewChange('attendance')}
        >
          Attendance
        </button>
        <button
          type="button"
          className="nav-link-btn touch-control"
          aria-current={view === 'departments' ? 'page' : undefined}
          onClick={() => handleViewChange('departments')}
        >
          Departments
        </button>
        <button
          type="button"
          className="nav-link-btn touch-control"
          aria-current={view === 'flagged' ? 'page' : undefined}
          onClick={() => handleViewChange('flagged')}
        >
          Flagged
        </button>
      </nav>

      <main id="main-content" className="flex-1 portal-container py-6 sm:py-8">
        {/* Page Heading */}
        <section className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1
              className="font-bold tracking-tight"
              style={{
                fontSize: 'var(--text-2xl)',
                lineHeight: 1.15,
                textWrap: 'balance',
                color: 'var(--color-ink-primary)',
              }}
            >
              {view === 'departments'
                ? 'Department Overview'
                : view === 'flagged'
                  ? 'Flagged Follow-ups'
                  : 'Student Attendance'}
            </h1>
            <p className="text-sm mt-1.5" style={{ color: 'var(--color-ink-secondary)' }}>
              <span className="font-mono-tabular">{summary.total.toLocaleString()}</span> records
              <span aria-hidden="true"> · </span>
              <span>{ENV_CONFIG.termLabel}</span>
              <span aria-hidden="true"> · </span>
              <span className="font-mono-tabular">
                {summary.attendancePercent.toFixed(1)}% attendance
              </span>
            </p>
          </div>

          <div className="text-xs font-mono-tabular flex flex-wrap items-center gap-x-3 gap-y-1" style={{ color: 'var(--color-ink-muted)' }}>
            <span>
              Seed {store.seedMs.toFixed(1)} ms
              {seedWithinBudget ? '' : ` (over ${ENV_CONFIG.seedBudgetMs} ms)`}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Query {queryResult.queryMs.toFixed(2)} ms
              {queryWithinBudget ? '' : ` (over ${ENV_CONFIG.queryBudgetMs} ms)`}
            </span>
          </div>
        </section>

        {/* Summary KPI Strip (2-col mobile, 4-col tablet+; clicking filters roster) */}
        <section aria-label="Attendance summary counts" className="summary-grid mb-7">
          {kpiCards.map((item) => {
            const isSelected = view === 'attendance' && statusFilter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                className="record-card"
                aria-pressed={isSelected}
                onClick={() => handleStatusSelect(isSelected ? 'all' : item.key)}
                style={
                  isSelected
                    ? {
                        borderColor: item.color,
                        boxShadow: `0 0 0 1px ${item.color}`,
                      }
                    : undefined
                }
              >
                <div className="w-full flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold" style={{ color: item.color }}>
                    {item.label}
                  </span>
                  <span className="font-mono-tabular text-xs" style={{ color: 'var(--color-ink-muted)' }}>
                    {item.percent}
                  </span>
                </div>
                <span
                  className="font-mono-tabular text-2xl font-bold tracking-tight mt-2"
                  style={{ color: 'var(--color-ink-primary)' }}
                >
                  {item.value.toLocaleString()}
                </span>
              </button>
            );
          })}
        </section>

        {view === 'departments' ? (
          <DepartmentOverview
            departments={departmentSummaries}
            onSelectDepartment={handleDepartmentSelect}
          />
        ) : (
          <>
            {/* Search & Filter Toolbar */}
            <section
              aria-label="Filter attendance records"
              className="mb-5 pb-5 flex flex-col gap-4"
              style={{ borderBottom: '1px solid var(--color-border)' }}
            >
              <div className="toolbar-grid">
                {/* Search input: 1rem font-size prevents iOS Safari zoom */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="attendance-search"
                    className="text-xs font-semibold"
                    style={{ color: 'var(--color-ink-secondary)' }}
                  >
                    Search student, ID, course, or room
                  </label>
                  <div className="relative flex items-center">
                    <Search
                      size={18}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3"
                      style={{ color: 'var(--color-ink-muted)' }}
                    />
                    <input
                      id="attendance-search"
                      type="search"
                      className="portal-input w-full pl-10 pr-11"
                      value={rawQuery}
                      maxLength={ENV_CONFIG.maxQueryLength}
                      autoComplete="off"
                      spellCheck={false}
                      onChange={(event) => handleQueryChange(event.target.value)}
                      placeholder="e.g. Priya Patel, CS 242, STU-100"
                    />
                    {rawQuery.length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleQueryChange('')}
                        className="touch-control absolute right-0 flex items-center justify-center bg-transparent border-0 cursor-pointer"
                        style={{ color: 'var(--color-ink-muted)' }}
                        aria-label="Clear search query"
                      >
                        <X size={18} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Department selector */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="department-filter"
                    className="text-xs font-semibold"
                    style={{ color: 'var(--color-ink-secondary)' }}
                  >
                    Department
                  </label>
                  <select
                    id="department-filter"
                    className="portal-select w-full px-3"
                    value={departmentFilter}
                    onChange={(event) => {
                      setDepartmentFilter(event.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="all">All departments</option>
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Sort selector */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="sort-order"
                    className="text-xs font-semibold"
                    style={{ color: 'var(--color-ink-secondary)' }}
                  >
                    Sort by
                  </label>
                  <select
                    id="sort-order"
                    className="portal-select w-full px-3"
                    value={sortOption}
                    onChange={(event) => {
                      setSortOption(event.target.value as SortOption);
                      setPage(1);
                    }}
                  >
                    {SORT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Reset button aligned with inputs on desktop */}
                {view === 'attendance' && (
                  <div className="flex flex-col gap-1.5 justify-end">
                    <span className="hidden lg:block text-xs font-semibold opacity-0" aria-hidden="true">
                      Actions
                    </span>
                    <button
                      type="button"
                      className="btn-secondary touch-control w-full"
                      onClick={handleResetFilters}
                      disabled={!hasActiveFilters}
                    >
                      <RotateCcw size={15} aria-hidden="true" />
                      <span>Reset Filters</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Status segmented filter control */}
              {view === 'attendance' && (
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div
                    className="flex items-center gap-1 p-1 rounded-lg overflow-x-auto max-w-full"
                    style={{ backgroundColor: 'var(--color-surface-subtle)' }}
                    role="group"
                    aria-label="Filter by attendance status"
                  >
                    {STATUS_TABS.map((tab) => (
                      <button
                        key={tab.value}
                        type="button"
                        aria-pressed={statusFilter === tab.value}
                        className="filter-tab-btn touch-control"
                        onClick={() => handleStatusSelect(tab.value)}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {wasSanitized && (
                    <p className="text-xs" style={{ color: 'var(--color-ink-muted)' }}>
                      Query sanitized to {ENV_CONFIG.maxQueryLength} characters max.
                    </p>
                  )}
                </div>
              )}

              {view === 'flagged' && (
                <p className="text-sm" style={{ color: 'var(--color-ink-secondary)' }}>
                  Showing all <strong>Absent</strong> and <strong>Late</strong> attendance records requiring follow-up.
                </p>
              )}
            </section>

            {/* Live results metadata bar */}
            <div
              className="flex flex-wrap items-center justify-between gap-2 mb-4 text-xs"
              style={{ color: 'var(--color-ink-secondary)' }}
              aria-live="polite"
            >
              <p className="font-mono-tabular">
                {queryResult.totalMatches === 0
                  ? '0 matches'
                  : `Showing ${rangeStart.toLocaleString()}–${rangeEnd.toLocaleString()} of ${queryResult.totalMatches.toLocaleString()} records`}
                {sanitizedInputPreview ? ` · "${sanitizedInputPreview}"` : ''}
              </p>

              <p className="font-mono-tabular" style={{ color: 'var(--color-ink-muted)' }}>
                Layout: {viewport.columnsLabel} ({viewport.breakpointLabel})
                <span aria-hidden="true"> · </span>
                Input: {viewport.pointerMode === 'coarse-touch' ? 'touch' : 'hover pointer'}
              </p>
            </div>

            {/* Responsive 1 / 2 / 3 / 4 column card grid */}
            {queryResult.items.length === 0 ? (
              <div
                className="p-10 text-center rounded-xl"
                style={{
                  backgroundColor: 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                }}
              >
                <h2 className="text-lg font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
                  No matching attendance records
                </h2>
                <p className="text-sm mt-1.5 max-w-md mx-auto" style={{ color: 'var(--color-ink-secondary)' }}>
                  Try broadening your search terms or clearing the department and status filters.
                </p>
                <button
                  type="button"
                  className="btn-primary touch-control mt-5"
                  onClick={handleResetFilters}
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <section aria-label="Attendance records" className="attendance-grid">
                {queryResult.items.map((record) => (
                  <AttendanceCard
                    key={record.id}
                    record={record}
                    onSelect={setSelectedRecord}
                  />
                ))}
              </section>
            )}

            {/* Pagination bar */}
            {queryResult.totalMatches > 0 && (
              <nav
                aria-label="Pagination"
                className="mt-8 pt-5 flex flex-col sm:flex-row items-center justify-between gap-4"
                style={{ borderTop: '1px solid var(--color-border)' }}
              >
                <p className="font-mono-tabular text-sm" style={{ color: 'var(--color-ink-secondary)' }}>
                  Page {queryResult.page.toLocaleString()} of {queryResult.totalPages.toLocaleString()}
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="btn-secondary touch-control"
                    disabled={queryResult.page <= 1}
                    onClick={() => setPage(1)}
                    aria-label="First page"
                  >
                    First
                  </button>
                  <button
                    type="button"
                    className="btn-secondary touch-control"
                    disabled={queryResult.page <= 1}
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                    aria-label="Previous page"
                  >
                    <ChevronLeft size={16} aria-hidden="true" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    className="btn-secondary touch-control"
                    disabled={queryResult.page >= queryResult.totalPages}
                    onClick={() => setPage((prev) => Math.min(queryResult.totalPages, prev + 1))}
                    aria-label="Next page"
                  >
                    <span>Next</span>
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="btn-secondary touch-control"
                    disabled={queryResult.page >= queryResult.totalPages}
                    onClick={() => setPage(queryResult.totalPages)}
                    aria-label="Last page"
                  >
                    Last
                  </button>
                </div>
              </nav>
            )}
          </>
        )}
      </main>

      <footer
        className="mt-10 py-6"
        style={{
          borderTop: '1px solid var(--color-border)',
          backgroundColor: 'var(--color-surface)',
        }}
      >
        <div
          className="portal-container flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
          style={{ color: 'var(--color-ink-muted)' }}
        >
          <span>Rollcall Student Attendance Portal · {ENV_CONFIG.termLabel}</span>
          <span className="font-mono-tabular">
            Page size {ENV_CONFIG.pageSize} · Max query {ENV_CONFIG.maxQueryLength} chars · Seed budget {ENV_CONFIG.seedBudgetMs} ms · Query budget {ENV_CONFIG.queryBudgetMs} ms
          </span>
        </div>
      </footer>

      {/* Non-blocking status toast */}
      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-sm z-40 px-4 py-3 rounded-lg text-sm font-medium shadow-lg"
          style={{
            backgroundColor: 'var(--color-ink-primary)',
            color: 'var(--color-surface)',
          }}
        >
          {notice}
        </div>
      )}

      <RecordDetailDrawer
        record={selectedRecord}
        onClose={() => setSelectedRecord(null)}
        onSave={handleSaveRecord}
      />
    </div>
  );
}
