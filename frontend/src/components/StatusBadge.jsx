import { getRegistrationStatusMeta } from '../utils/format.js';

export function RegistrationStatusBadge({ status }) {
  const meta = getRegistrationStatusMeta(status);
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${meta.className}`}
    >
      {meta.label}
    </span>
  );
}

export function AttendeeStatusBadge({ status }) {
  const styles = {
    registered: 'bg-rose-50 text-rose-700 border-rose-200',
    attended: 'bg-amber-50 text-amber-700 border-amber-200',
    completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    cancelled: 'bg-slate-100 text-slate-500 border-slate-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${
        styles[status] || styles.registered
      }`}
    >
      {status}
    </span>
  );
}

export function RoleBadge({ role }) {
  const styles = {
    admin: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    organizer: 'bg-violet-50 text-violet-700 border-violet-200',
    student: 'bg-rose-50 text-rose-700 border-rose-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${
        styles[role] || styles.student
      }`}
    >
      {role}
    </span>
  );
}
