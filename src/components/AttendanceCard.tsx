import { CheckCircle2, Clock, FileCheck2, XCircle } from 'lucide-react';
import type { AttendanceRecord, AttendanceStatus } from '../data/attendanceStore';

interface StatusMeta {
  readonly label: string;
  readonly colorVar: string;
  readonly barColor: string;
  readonly Icon: typeof CheckCircle2;
}

export const STATUS_META: Record<AttendanceStatus, StatusMeta> = {
  present: {
    label: 'Present',
    colorVar: 'var(--color-present)',
    barColor: '#16a34a',
    Icon: CheckCircle2,
  },
  late: {
    label: 'Late',
    colorVar: 'var(--color-late)',
    barColor: '#ca8a04',
    Icon: Clock,
  },
  absent: {
    label: 'Absent',
    colorVar: 'var(--color-absent)',
    barColor: '#dc2626',
    Icon: XCircle,
  },
  excused: {
    label: 'Excused',
    colorVar: 'var(--color-excused)',
    barColor: '#64748b',
    Icon: FileCheck2,
  },
};

interface AttendanceCardProps {
  record: AttendanceRecord;
  onSelect: (record: AttendanceRecord) => void;
}

export function AttendanceCard({ record, onSelect }: AttendanceCardProps) {
  const statusInfo = STATUS_META[record.status];
  const StatusIcon = statusInfo.Icon;

  return (
    <button
      type="button"
      className="record-card"
      onClick={() => onSelect(record)}
      aria-label={`Inspect attendance for ${record.studentName}, ${record.courseCode}, ${statusInfo.label}`}
    >
      <div className="w-full">
        {/* Quiet unboxed kicker metadata with typographic separators */}
        <div
          className="flex items-center justify-between gap-2 text-xs mb-2.5"
          style={{ color: 'var(--color-ink-muted)' }}
        >
          <span className="truncate">
            <span className="font-mono-tabular font-medium" style={{ color: 'var(--color-ink-secondary)' }}>
              {record.courseCode}
            </span>
            <span aria-hidden="true"> · </span>
            <span>{record.room}</span>
          </span>
          <span className="font-mono-tabular shrink-0">{record.date}</span>
        </div>

        {/* Primary identity */}
        <h3
          className="record-card-title text-base font-semibold leading-snug tracking-tight truncate transition-colors"
          style={{ color: 'var(--color-ink-primary)' }}
        >
          {record.studentName}
        </h3>

        <p
          className="text-xs mt-1 truncate"
          style={{ color: 'var(--color-ink-secondary)' }}
        >
          <span className="font-mono-tabular">{record.studentId}</span>
          <span aria-hidden="true"> · </span>
          <span>{record.department}</span>
        </p>
      </div>

      {/* Bottom status & attendance rate row */}
      <div
        className="w-full mt-4 pt-3 flex flex-col gap-2"
        style={{ borderTop: '1px solid var(--color-border)' }}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap shrink-0"
            style={{ color: statusInfo.colorVar }}
          >
            <StatusIcon size={16} aria-hidden="true" strokeWidth={2} />
            {statusInfo.label}
          </span>

          <span
            className="font-mono-tabular text-xs font-medium whitespace-nowrap shrink-0"
            style={{ color: 'var(--color-ink-secondary)' }}
          >
            {record.attendanceRate}% term
          </span>
        </div>

        {/* Minimal hairline attendance meter */}
        <div
          className="w-full h-1.5 rounded-full overflow-hidden"
          style={{ backgroundColor: 'var(--color-surface-subtle)' }}
          aria-hidden="true"
        >
          <div
            className="h-full rounded-full"
            style={{
              width: `${record.attendanceRate}%`,
              backgroundColor: statusInfo.barColor,
            }}
          />
        </div>

        <div
          className="flex items-center justify-between gap-2 text-xs"
          style={{ color: 'var(--color-ink-muted)' }}
        >
          <span className="font-mono-tabular">
            {record.checkInTime === '—' ? 'No check-in' : `Check-in ${record.checkInTime}`}
          </span>
          {record.note ? (
            <span className="truncate max-w-[55%]" title={record.note}>
              {record.note}
            </span>
          ) : (
            <span className="shrink-0">Edit record</span>
          )}
        </div>
      </div>
    </button>
  );
}
