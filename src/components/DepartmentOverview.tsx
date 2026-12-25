import { ArrowRight } from 'lucide-react';
import type { DepartmentSummary } from '../data/attendanceStore';

interface DepartmentOverviewProps {
  departments: readonly DepartmentSummary[];
  onSelectDepartment: (department: string) => void;
}

export function DepartmentOverview({
  departments,
  onSelectDepartment,
}: DepartmentOverviewProps) {
  return (
    <section aria-labelledby="department-overview-heading">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
        <div>
          <h2
            id="department-overview-heading"
            className="text-xl font-bold tracking-tight"
            style={{ color: 'var(--color-ink-primary)' }}
          >
            Attendance by Department
          </h2>
          <p className="text-sm mt-1" style={{ color: 'var(--color-ink-secondary)' }}>
            Select any department to filter all matching attendance records in the roster.
          </p>
        </div>
      </div>

      <div className="department-grid">
        {departments.map((dept) => (
          <button
            key={dept.department}
            type="button"
            className="record-card"
            onClick={() => onSelectDepartment(dept.department)}
            aria-label={`View ${dept.total.toLocaleString()} records for ${dept.department}`}
          >
            <div className="w-full">
              <p className="font-mono-tabular text-xs" style={{ color: 'var(--color-ink-muted)' }}>
                {dept.total.toLocaleString()} records
              </p>
              <h3
                className="record-card-title text-base font-semibold mt-1 tracking-tight transition-colors"
                style={{ color: 'var(--color-ink-primary)' }}
              >
                {dept.department}
              </h3>

              <div className="mt-4 flex items-baseline justify-between gap-2">
                <span
                  className="font-mono-tabular text-2xl font-bold tracking-tight"
                  style={{ color: 'var(--color-ink-primary)' }}
                >
                  {dept.attendancePercent.toFixed(1)}%
                </span>
                <span className="text-xs" style={{ color: 'var(--color-ink-muted)' }}>
                  present + late
                </span>
              </div>

              <div
                className="w-full h-1.5 rounded-full overflow-hidden mt-2.5"
                style={{ backgroundColor: 'var(--color-surface-subtle)' }}
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${dept.attendancePercent}%`,
                    backgroundColor: 'var(--color-accent)',
                  }}
                />
              </div>
            </div>

            <div
              className="w-full mt-4 pt-3 flex items-center justify-between gap-2 text-xs"
              style={{ borderTop: '1px solid var(--color-border)', color: 'var(--color-ink-secondary)' }}
            >
              <span className="font-mono-tabular">
                P {dept.present.toLocaleString()} · L {dept.late.toLocaleString()} · A {dept.absent.toLocaleString()}
              </span>
              <ArrowRight size={15} aria-hidden="true" style={{ color: 'var(--color-ink-muted)' }} />
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
