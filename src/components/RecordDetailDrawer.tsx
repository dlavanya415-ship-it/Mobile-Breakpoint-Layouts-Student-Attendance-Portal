import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  sanitizeNote,
  type AttendanceRecord,
  type AttendanceStatus,
} from '../data/attendanceStore';
import { STATUS_META } from './AttendanceCard';

const STATUS_ORDER: readonly AttendanceStatus[] = ['present', 'late', 'absent', 'excused'];

interface RecordDetailDrawerProps {
  record: AttendanceRecord | null;
  onClose: () => void;
  onSave: (id: number, nextStatus: AttendanceStatus, nextNote: string) => void;
}

export function RecordDetailDrawer({ record, onClose, onSave }: RecordDetailDrawerProps) {
  const [status, setStatus] = useState<AttendanceStatus>('present');
  const [note, setNote] = useState<string>('');

  useEffect(() => {
    if (record) {
      setStatus(record.status);
      setNote(record.note);
    }
  }, [record]);

  useEffect(() => {
    if (!record) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [record, onClose]);

  if (!record) {
    return null;
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSave(record.id, status, sanitizeNote(note));
  };

  return (
    <div
      className="detail-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="record-drawer-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="detail-panel">
        <div className="detail-grab-handle" aria-hidden="true" />

        <div className="flex items-start justify-between gap-4 pb-4" style={{ borderBottom: '1px solid var(--color-border)' }}>
          <div className="min-w-0">
            <p className="font-mono-tabular text-xs" style={{ color: 'var(--color-ink-muted)' }}>
              {record.studentId} · Record #{record.id}
            </p>
            <h2
              id="record-drawer-title"
              className="text-xl font-bold tracking-tight mt-1 truncate"
              style={{ color: 'var(--color-ink-primary)' }}
            >
              {record.studentName}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="btn-secondary touch-control shrink-0"
            style={{ paddingInline: '0', width: '44px' }}
            aria-label="Close record details"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Clean key-value summary list */}
        <dl
          className="grid grid-cols-2 gap-x-4 gap-y-3 py-5 text-sm"
          style={{ borderBottom: '1px solid var(--color-border)' }}
        >
          <div>
            <dt className="text-xs" style={{ color: 'var(--color-ink-muted)' }}>Course</dt>
            <dd className="font-medium mt-0.5" style={{ color: 'var(--color-ink-primary)' }}>
              {record.courseCode}
            </dd>
            <dd className="text-xs mt-0.5 truncate" style={{ color: 'var(--color-ink-secondary)' }}>
              {record.courseTitle}
            </dd>
          </div>

          <div>
            <dt className="text-xs" style={{ color: 'var(--color-ink-muted)' }}>Department</dt>
            <dd className="font-medium mt-0.5" style={{ color: 'var(--color-ink-primary)' }}>
              {record.department}
            </dd>
            <dd className="text-xs mt-0.5" style={{ color: 'var(--color-ink-secondary)' }}>
              {record.room}
            </dd>
          </div>

          <div>
            <dt className="text-xs" style={{ color: 'var(--color-ink-muted)' }}>Session Date</dt>
            <dd className="font-mono-tabular font-medium mt-0.5" style={{ color: 'var(--color-ink-primary)' }}>
              {record.date}
            </dd>
          </div>

          <div>
            <dt className="text-xs" style={{ color: 'var(--color-ink-muted)' }}>Check-in / Term Rate</dt>
            <dd className="font-mono-tabular font-medium mt-0.5" style={{ color: 'var(--color-ink-primary)' }}>
              {record.checkInTime} · {record.attendanceRate}%
            </dd>
          </div>
        </dl>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-5">
          <fieldset className="border-0 p-0 m-0">
            <legend className="text-sm font-semibold mb-3" style={{ color: 'var(--color-ink-primary)' }}>
              Attendance Status
            </legend>
            <div className="grid grid-cols-2 gap-2.5">
              {STATUS_ORDER.map((item) => {
                const meta = STATUS_META[item];
                const Icon = meta.Icon;
                const selected = status === item;
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setStatus(item)}
                    className="status-option-btn touch-control"
                    style={
                      selected
                        ? {
                            borderColor: meta.colorVar,
                            backgroundColor:
                              item === 'present'
                                ? 'var(--color-present-bg)'
                                : item === 'late'
                                  ? 'var(--color-late-bg)'
                                  : item === 'absent'
                                    ? 'var(--color-absent-bg)'
                                    : 'var(--color-excused-bg)',
                          }
                        : undefined
                    }
                  >
                    <span
                      className="inline-flex items-center gap-1.5 text-sm font-semibold"
                      style={{ color: selected ? meta.colorVar : 'var(--color-ink-primary)' }}
                    >
                      <Icon size={16} aria-hidden="true" />
                      {meta.label}
                    </span>
                    <span className="text-xs" style={{ color: 'var(--color-ink-muted)' }}>
                      {selected ? 'Selected' : 'Tap to assign'}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="record-note-input"
              className="text-sm font-semibold"
              style={{ color: 'var(--color-ink-primary)' }}
            >
              Instructor Note
            </label>
            <textarea
              id="record-note-input"
              className="portal-textarea w-full p-3"
              rows={3}
              maxLength={180}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Optional note (control characters are stripped automatically)"
            />
            <span className="text-xs text-right font-mono-tabular" style={{ color: 'var(--color-ink-muted)' }}>
              {note.length} / 180
            </span>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button type="button" className="btn-secondary touch-control" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary touch-control">
              Save Record
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
