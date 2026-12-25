import { ENV_CONFIG } from '../config/env';

export type AttendanceStatus = 'present' | 'late' | 'absent' | 'excused';
export type StatusFilter = 'all' | AttendanceStatus | 'flagged';
export type SortOption = 'date-desc' | 'date-asc' | 'name-asc' | 'rate-asc' | 'rate-desc';

export interface AttendanceRecord {
  readonly id: number;
  readonly studentId: string;
  readonly studentName: string;
  readonly department: string;
  readonly courseCode: string;
  readonly courseTitle: string;
  readonly room: string;
  readonly date: string; // YYYY-MM-DD
  readonly checkInTime: string; // HH:MM or '—'
  status: AttendanceStatus;
  readonly attendanceRate: number; // 0..100 integer
  note: string;
}

export interface AttendanceQueryParams {
  query?: string;
  status?: StatusFilter;
  department?: string; // 'all' or department name
  sort?: SortOption;
  page?: number;
  pageSize?: number;
}

export interface AttendanceSummary {
  readonly total: number;
  readonly present: number;
  readonly late: number;
  readonly absent: number;
  readonly excused: number;
  readonly attendancePercent: number;
}

export interface DepartmentSummary {
  readonly department: string;
  readonly total: number;
  readonly present: number;
  readonly late: number;
  readonly absent: number;
  readonly excused: number;
  readonly attendancePercent: number;
}

export interface AttendanceQueryResult {
  readonly items: readonly AttendanceRecord[];
  readonly totalMatches: number;
  readonly page: number;
  readonly pageSize: number;
  readonly totalPages: number;
  readonly sanitizedQuery: string;
  readonly queryMs: number;
}

export interface StoreOptions {
  readonly datasetSize?: number;
  readonly maxQueryLength?: number;
  readonly defaultPageSize?: number;
  readonly seed?: number;
}

export const DEPARTMENTS: readonly string[] = Object.freeze([
  'Computer Science',
  'Mathematics',
  'Biology',
  'Mechanical Engineering',
  'Economics',
  'Psychology',
  'Architecture',
  'History',
]);

interface CourseMeta {
  readonly code: string;
  readonly title: string;
  readonly department: string;
  readonly room: string;
}

const COURSES: readonly CourseMeta[] = Object.freeze([
  { code: 'CS 101', title: 'Foundations of Computing', department: 'Computer Science', room: 'Gates 204' },
  { code: 'CS 242', title: 'Data Structures & Algorithms', department: 'Computer Science', room: 'Gates 118' },
  { code: 'CS 315', title: 'Human-Computer Interaction', department: 'Computer Science', room: 'Turing 302' },
  { code: 'MATH 120', title: 'Linear Algebra', department: 'Mathematics', room: 'Euler 105' },
  { code: 'MATH 231', title: 'Probability & Statistics', department: 'Mathematics', room: 'Euler 210' },
  { code: 'MATH 308', title: 'Discrete Optimization', department: 'Mathematics', room: 'Euler 114' },
  { code: 'BIO 110', title: 'Cellular Biology', department: 'Biology', room: 'Mendel 401' },
  { code: 'BIO 224', title: 'Genetics & Genomics', department: 'Biology', room: 'Mendel 215' },
  { code: 'BIO 318', title: 'Human Physiology', department: 'Biology', room: 'Mendel 308' },
  { code: 'ME 140', title: 'Engineering Mechanics', department: 'Mechanical Engineering', room: 'Watt 112' },
  { code: 'ME 260', title: 'Thermodynamics', department: 'Mechanical Engineering', room: 'Watt 220' },
  { code: 'ME 345', title: 'Control Systems', department: 'Mechanical Engineering', room: 'Watt 305' },
  { code: 'ECON 101', title: 'Microeconomic Principles', department: 'Economics', room: 'Keynes 101' },
  { code: 'ECON 215', title: 'Econometrics', department: 'Economics', room: 'Keynes 204' },
  { code: 'ECON 312', title: 'International Trade', department: 'Economics', room: 'Keynes 116' },
  { code: 'PSY 105', title: 'Cognitive Psychology', department: 'Psychology', room: 'James 120' },
  { code: 'PSY 230', title: 'Developmental Science', department: 'Psychology', room: 'James 212' },
  { code: 'PSY 340', title: 'Research Methods', department: 'Psychology', room: 'James 301' },
  { code: 'ARCH 112', title: 'Architectural Drawing', department: 'Architecture', room: 'Studio A' },
  { code: 'ARCH 220', title: 'Structural Materials', department: 'Architecture', room: 'Studio C' },
  { code: 'ARCH 305', title: 'Urban Form & Mobility', department: 'Architecture', room: 'Studio B' },
  { code: 'HIST 104', title: 'Modern World History', department: 'History', room: 'Bancroft 108' },
  { code: 'HIST 218', title: 'History of Science', department: 'History', room: 'Bancroft 202' },
  { code: 'HIST 322', title: 'Public Policy Archives', department: 'History', room: 'Bancroft 310' },
]);

const FIRST_NAMES: readonly string[] = Object.freeze([
  'Aarav', 'Amara', 'Benjamin', 'Camila', 'Daniel', 'Priya', 'Elena', 'Ethan',
  'Fatima', 'Gabriel', 'Hannah', 'Isaac', 'Julia', 'Kenji', 'Layla', 'Lucas',
  'Maya', 'Mateo', 'Nadia', 'Noah', 'Olivia', 'Omar', 'Rachel', 'Samuel',
  'Sofia', 'Tariq', 'Uma', 'Victor', 'Willa', 'Yuki', 'Zara', 'Ananya',
  'David', 'Grace', 'Henry', 'Iris', 'Liam', 'Meera', 'Owen', 'Sana',
]);

const LAST_NAMES: readonly string[] = Object.freeze([
  'Patel', 'Nguyen', 'Garcia', 'Kim', 'Johnson', 'Okafor', 'Martinez', 'Chen',
  'Hernandez', 'Singh', 'Brown', 'Williams', 'Tanaka', 'Ali', 'Miller', 'Lopez',
  'Reyes', 'Davis', 'Sharma', 'Wilson', 'Nakamura', 'Rossi', 'Kowalski', 'Santos',
  'Mensah', 'Taylor', 'Anderson', 'Thomas', 'Nair', 'Rivera', 'Hussain', 'Clark',
]);

// Deterministic session dates spanning Fall Term 2026 (weekdays, most recent first).
const SESSION_DATES: readonly string[] = (() => {
  const dates: string[] = [];
  const start = new Date(Date.UTC(2026, 11, 18)); // 2026-12-18
  const cursor = new Date(start.getTime());
  while (dates.length < 60) {
    const day = cursor.getUTCDay();
    if (day !== 0 && day !== 6) {
      dates.push(cursor.toISOString().slice(0, 10));
    }
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return Object.freeze(dates);
})();

const CHECK_IN_TIMES_ON_TIME: readonly string[] = Object.freeze([
  '08:52', '08:55', '08:57', '08:59', '09:00', '10:25', '10:28', '13:54', '13:58', '15:26',
]);

const CHECK_IN_TIMES_LATE: readonly string[] = Object.freeze([
  '09:09', '09:14', '09:21', '10:41', '10:48', '14:12', '14:19', '15:44',
]);

const SAMPLE_NOTES: Record<AttendanceStatus, readonly string[]> = {
  present: [''],
  late: ['Transit delay', 'Lab handover', 'Arrived after quiz'],
  absent: ['No notice received', 'Follow-up email sent', 'Missed practical'],
  excused: ['Medical documentation', 'University athletics', 'Academic conference'],
};

const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/g;
const MULTI_SPACE_RE = /\s+/g;

/**
 * Deterministic Mulberry32 PRNG for reproducible datasets and benchmarks.
 */
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Sanitizes search input: strips ASCII control characters, collapses whitespace,
 * trims leading/trailing spaces, and enforces maxQueryLength.
 */
export function sanitizeQuery(
  raw: string,
  maxLength: number = ENV_CONFIG.maxQueryLength
): string {
  if (typeof raw !== 'string') {
    return '';
  }
  const safeMax = Math.max(0, Math.floor(maxLength));
  const stripped = raw.replace(CONTROL_CHARS_RE, ' ').replace(MULTI_SPACE_RE, ' ').trim();
  return stripped.slice(0, safeMax);
}

/**
 * Sanitizes user-entered instructor notes to remove control characters and cap length.
 */
export function sanitizeNote(raw: string, maxLength: number = 180): string {
  if (typeof raw !== 'string') {
    return '';
  }
  const safeMax = Math.max(0, Math.floor(maxLength));
  return raw.replace(CONTROL_CHARS_RE, ' ').replace(MULTI_SPACE_RE, ' ').trim().slice(0, safeMax);
}

/**
 * Escapes CSV cell content (RFC 4180) and neutralizes spreadsheet formula injection.
 */
export function escapeCsvCell(value: string | number): string {
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

export class AttendanceStore {
  public readonly datasetSize: number;
  public readonly maxQueryLength: number;
  public readonly defaultPageSize: number;
  public readonly seedMs: number;

  private readonly records: AttendanceRecord[];
  private readonly searchIndex: string[];
  private readonly byDepartment: Map<string, number[]>;
  private readonly counts: Record<AttendanceStatus, number>;
  private readonly deptCounts: Map<string, Record<AttendanceStatus, number>>;

  // Records are seeded in descending date order (0..N-1).
  private readonly dateDescOrder: Int32Array;
  private readonly dateAscOrder: Int32Array;
  private nameAscOrder: Int32Array | null = null;
  private rateAscOrder: Int32Array | null = null;
  private rateDescOrder: Int32Array | null = null;

  constructor(options: StoreOptions = {}) {
    this.datasetSize = Math.max(0, Math.floor(options.datasetSize ?? ENV_CONFIG.datasetSize));
    this.maxQueryLength = Math.max(1, Math.floor(options.maxQueryLength ?? ENV_CONFIG.maxQueryLength));
    this.defaultPageSize = Math.max(1, Math.floor(options.defaultPageSize ?? ENV_CONFIG.pageSize));
    const seed = options.seed ?? 20261225;

    const t0 = nowMs();
    const rng = createRng(seed);

    this.records = new Array<AttendanceRecord>(this.datasetSize);
    this.searchIndex = new Array<string>(this.datasetSize);
    this.byDepartment = new Map<string, number[]>();
    this.counts = { present: 0, late: 0, absent: 0, excused: 0 };
    this.deptCounts = new Map<string, Record<AttendanceStatus, number>>();

    for (const dept of DEPARTMENTS) {
      this.byDepartment.set(dept, []);
      this.deptCounts.set(dept, { present: 0, late: 0, absent: 0, excused: 0 });
    }

    const numDates = SESSION_DATES.length;
    const numCourses = COURSES.length;
    const numFirst = FIRST_NAMES.length;
    const numLast = LAST_NAMES.length;

    // Pre-build a pool of deterministic student identities so records reflect realistic repeat attendance.
    const studentPoolSize = Math.max(250, Math.min(4800, Math.floor(this.datasetSize / 11)));
    const studentNames = new Array<string>(studentPoolSize);
    const studentIds = new Array<string>(studentPoolSize);
    const studentBaseRates = new Uint8Array(studentPoolSize);

    for (let s = 0; s < studentPoolSize; s += 1) {
      const f = FIRST_NAMES[(s * 7 + Math.floor(rng() * numFirst)) % numFirst];
      const l = LAST_NAMES[(s * 13 + Math.floor(rng() * numLast)) % numLast];
      studentNames[s] = `${f} ${l}`;
      studentIds[s] = `STU-${String(100001 + s).padStart(6, '0')}`;
      // Skew realistic term attendance rates between 62% and 100%.
      const roll = rng();
      studentBaseRates[s] =
        roll < 0.72
          ? 88 + Math.floor(rng() * 13)
          : roll < 0.92
            ? 74 + Math.floor(rng() * 14)
            : 58 + Math.floor(rng() * 16);
    }

    this.dateDescOrder = new Int32Array(this.datasetSize);
    this.dateAscOrder = new Int32Array(this.datasetSize);

    for (let i = 0; i < this.datasetSize; i += 1) {
      // Spread indices evenly across dates from newest (0) to oldest (numDates - 1).
      const dateIdx = Math.floor((i * numDates) / Math.max(1, this.datasetSize));
      const date = SESSION_DATES[dateIdx];
      const course = COURSES[Math.floor(rng() * numCourses)];
      const studentIdx = Math.floor(rng() * studentPoolSize);
      const studentName = studentNames[studentIdx];
      const studentId = studentIds[studentIdx];
      const baseRate = studentBaseRates[studentIdx];

      const statusRoll = rng();
      let status: AttendanceStatus;
      if (statusRoll < 0.79) {
        status = 'present';
      } else if (statusRoll < 0.885) {
        status = 'late';
      } else if (statusRoll < 0.955) {
        status = 'absent';
      } else {
        status = 'excused';
      }

      const checkInTime =
        status === 'present'
          ? CHECK_IN_TIMES_ON_TIME[i % CHECK_IN_TIMES_ON_TIME.length]
          : status === 'late'
            ? CHECK_IN_TIMES_LATE[i % CHECK_IN_TIMES_LATE.length]
            : '—';

      const notes = SAMPLE_NOTES[status];
      const note = status === 'present' ? '' : notes[i % notes.length];

      const record: AttendanceRecord = {
        id: i + 1,
        studentId,
        studentName,
        department: course.department,
        courseCode: course.code,
        courseTitle: course.title,
        room: course.room,
        date,
        checkInTime,
        status,
        attendanceRate: baseRate,
        note,
      };

      this.records[i] = record;
      // Single normalized lowercase string per record enables fast substring matching without regex.
      this.searchIndex[i] = `${studentName} ${studentId} ${course.code} ${course.title} ${course.department} ${course.room} ${date}`.toLowerCase();

      this.counts[status] += 1;
      const dCounts = this.deptCounts.get(course.department)!;
      dCounts[status] += 1;
      this.byDepartment.get(course.department)!.push(i);

      this.dateDescOrder[i] = i;
      this.dateAscOrder[this.datasetSize - 1 - i] = i;
    }

    this.seedMs = Math.max(0, nowMs() - t0);
  }

  public getRecordById(id: number): AttendanceRecord | undefined {
    if (!Number.isInteger(id) || id < 1 || id > this.records.length) {
      return undefined;
    }
    return this.records[id - 1];
  }

  public getSummary(): AttendanceSummary {
    const total = this.datasetSize;
    const attended = this.counts.present + this.counts.late;
    const attendancePercent = total === 0 ? 0 : Number(((attended / total) * 100).toFixed(1));
    return {
      total,
      present: this.counts.present,
      late: this.counts.late,
      absent: this.counts.absent,
      excused: this.counts.excused,
      attendancePercent,
    };
  }

  public getDepartmentSummaries(): DepartmentSummary[] {
    return DEPARTMENTS.map((department) => {
      const c = this.deptCounts.get(department)!;
      const total = c.present + c.late + c.absent + c.excused;
      const attended = c.present + c.late;
      return {
        department,
        total,
        present: c.present,
        late: c.late,
        absent: c.absent,
        excused: c.excused,
        attendancePercent: total === 0 ? 0 : Number(((attended / total) * 100).toFixed(1)),
      };
    });
  }

  public updateRecord(
    id: number,
    nextStatus: AttendanceStatus,
    nextNote?: string
  ): AttendanceRecord | undefined {
    const record = this.getRecordById(id);
    if (!record) {
      return undefined;
    }

    if (record.status !== nextStatus) {
      this.counts[record.status] -= 1;
      this.counts[nextStatus] += 1;

      const dCounts = this.deptCounts.get(record.department);
      if (dCounts) {
        dCounts[record.status] -= 1;
        dCounts[nextStatus] += 1;
      }
      record.status = nextStatus;
    }

    if (nextNote !== undefined) {
      record.note = sanitizeNote(nextNote);
    }

    return { ...record };
  }

  private getSortedIndices(sort: SortOption): Int32Array {
    if (sort === 'date-desc') {
      return this.dateDescOrder;
    }
    if (sort === 'date-asc') {
      return this.dateAscOrder;
    }
    if (sort === 'name-asc') {
      if (!this.nameAscOrder) {
        const arr = Array.from({ length: this.datasetSize }, (_, idx) => idx);
        arr.sort((a, b) => {
          const nameCmp = this.records[a].studentName.localeCompare(this.records[b].studentName);
          return nameCmp !== 0 ? nameCmp : a - b;
        });
        this.nameAscOrder = Int32Array.from(arr);
      }
      return this.nameAscOrder;
    }
    if (sort === 'rate-asc') {
      if (!this.rateAscOrder) {
        const arr = Array.from({ length: this.datasetSize }, (_, idx) => idx);
        arr.sort((a, b) => {
          const diff = this.records[a].attendanceRate - this.records[b].attendanceRate;
          return diff !== 0 ? diff : a - b;
        });
        this.rateAscOrder = Int32Array.from(arr);
      }
      return this.rateAscOrder;
    }
    if (!this.rateDescOrder) {
      const arr = Array.from({ length: this.datasetSize }, (_, idx) => idx);
      arr.sort((a, b) => {
        const diff = this.records[b].attendanceRate - this.records[a].attendanceRate;
        return diff !== 0 ? diff : a - b;
      });
      this.rateDescOrder = Int32Array.from(arr);
    }
    return this.rateDescOrder;
  }

  private matchesStatus(status: AttendanceStatus, filter: StatusFilter): boolean {
    if (filter === 'all') {
      return true;
    }
    if (filter === 'flagged') {
      return status === 'absent' || status === 'late';
    }
    return status === filter;
  }

  public query(params: AttendanceQueryParams = {}): AttendanceQueryResult {
    const t0 = nowMs();

    const sanitizedQuery = sanitizeQuery(params.query ?? '', this.maxQueryLength);
    const terms =
      sanitizedQuery.length > 0 ? sanitizedQuery.toLowerCase().split(' ').filter(Boolean) : [];
    const statusFilter: StatusFilter = params.status ?? 'all';
    const departmentFilter = params.department && params.department !== 'all' ? params.department : null;
    const sort: SortOption = params.sort ?? 'date-desc';
    const rawPageSize = params.pageSize ?? this.defaultPageSize;
    const pageSize = Math.max(1, Math.min(200, Number.isFinite(rawPageSize) ? Math.floor(rawPageSize) : this.defaultPageSize));

    const hasFilters = terms.length > 0 || statusFilter !== 'all' || departmentFilter !== null;
    let totalMatches = 0;
    let matchedIndices: number[] | null = null;
    let directOrder: Int32Array | null = null;

    if (!hasFilters) {
      directOrder = this.getSortedIndices(sort);
      totalMatches = this.datasetSize;
    } else if (departmentFilter !== null && !this.byDepartment.has(departmentFilter)) {
      totalMatches = 0;
      matchedIndices = [];
    } else {
      matchedIndices = [];
      const order =
        departmentFilter !== null && (sort === 'date-desc' || sort === 'date-asc')
          ? null
          : this.getSortedIndices(sort);

      if (departmentFilter !== null && order === null) {
        const bucket = this.byDepartment.get(departmentFilter)!;
        const asc = sort === 'date-asc';
        for (let k = 0; k < bucket.length; k += 1) {
          const idx = asc ? bucket[bucket.length - 1 - k] : bucket[k];
          const rec = this.records[idx];
          if (!this.matchesStatus(rec.status, statusFilter)) {
            continue;
          }
          if (terms.length > 0) {
            const hay = this.searchIndex[idx];
            let allMatch = true;
            for (let t = 0; t < terms.length; t += 1) {
              if (!hay.includes(terms[t])) {
                allMatch = false;
                break;
              }
            }
            if (!allMatch) {
              continue;
            }
          }
          matchedIndices.push(idx);
        }
      } else {
        const source = order!;
        for (let k = 0; k < source.length; k += 1) {
          const idx = source[k];
          const rec = this.records[idx];
          if (departmentFilter !== null && rec.department !== departmentFilter) {
            continue;
          }
          if (!this.matchesStatus(rec.status, statusFilter)) {
            continue;
          }
          if (terms.length > 0) {
            const hay = this.searchIndex[idx];
            let allMatch = true;
            for (let t = 0; t < terms.length; t += 1) {
              if (!hay.includes(terms[t])) {
                allMatch = false;
                break;
              }
            }
            if (!allMatch) {
              continue;
            }
          }
          matchedIndices.push(idx);
        }
      }

      totalMatches = matchedIndices.length;
    }

    const totalPages = Math.max(1, Math.ceil(totalMatches / pageSize));
    const rawPage = params.page ?? 1;
    const requestedPage = Number.isFinite(rawPage) ? Math.floor(rawPage) : 1;
    const page = Math.min(totalPages, Math.max(1, requestedPage));

    const start = (page - 1) * pageSize;
    const end = Math.min(totalMatches, start + pageSize);
    const items: AttendanceRecord[] = [];

    if (directOrder !== null) {
      for (let k = start; k < end; k += 1) {
        items.push(this.records[directOrder[k]]);
      }
    } else if (matchedIndices !== null) {
      for (let k = start; k < end; k += 1) {
        items.push(this.records[matchedIndices[k]]);
      }
    }

    const queryMs = Math.max(0, nowMs() - t0);

    return {
      items,
      totalMatches,
      page,
      pageSize,
      totalPages,
      sanitizedQuery,
      queryMs,
    };
  }

  public exportCsv(params: AttendanceQueryParams = {}, maxRows: number = 2500): string {
    const safeLimit = Math.max(1, Math.min(10_000, Math.floor(maxRows)));
    const result = this.query({ ...params, page: 1, pageSize: safeLimit });
    const header = [
      'Student ID',
      'Student Name',
      'Department',
      'Course Code',
      'Course Title',
      'Room',
      'Date',
      'Check-in',
      'Status',
      'Attendance Rate (%)',
      'Note',
    ].join(',');

    const lines = result.items.map((r) =>
      [
        escapeCsvCell(r.studentId),
        escapeCsvCell(r.studentName),
        escapeCsvCell(r.department),
        escapeCsvCell(r.courseCode),
        escapeCsvCell(r.courseTitle),
        escapeCsvCell(r.room),
        escapeCsvCell(r.date),
        escapeCsvCell(r.checkInTime),
        escapeCsvCell(r.status),
        escapeCsvCell(r.attendanceRate),
        escapeCsvCell(r.note),
      ].join(',')
    );

    return [header, ...lines].join('\n');
  }
}

let singletonStore: AttendanceStore | null = null;

export function getAttendanceStore(): AttendanceStore {
  if (!singletonStore) {
    singletonStore = new AttendanceStore({
      datasetSize: ENV_CONFIG.datasetSize,
      maxQueryLength: ENV_CONFIG.maxQueryLength,
      defaultPageSize: ENV_CONFIG.pageSize,
    });
  }
  return singletonStore;
}
