export function formatDate(dateInput) {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toISOString().slice(0, 10);
}

export function formatReadableDate(dateInput) {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatTime(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatTimeRange(start, end) {
  const s = formatTime(start);
  const e = formatTime(end);
  if (s && e) return `${s} - ${e}`;
  return s || '';
}

export function formatDateTimeLocalInput(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatCountdown(dateInput) {
  if (!dateInput) return '';
  const diff = new Date(dateInput).getTime() - Date.now();
  if (diff <= 0) return 'Ended';
  const totalMinutes = Math.floor(diff / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export function getInitials(text = '') {
  const words = String(text).trim().split(/\s+/).filter(Boolean);
  if (!words.length) return 'EV';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export const CATEGORY_OPTIONS = [
  'Technology',
  'Cultural',
  'Workshop',
  'Sports',
  'Seminar',
  'Hackathon',
  'Career',
  'Arts',
  'Science',
  'General',
];

export const LEVEL_OPTIONS = ['Beginner', 'Intermediate', 'Advanced', 'All Levels'];

export function getTagColor(index) {
  const styles = [
    'bg-rose-50 text-rose-600 border-rose-100',
    'bg-orange-50 text-orange-600 border-orange-100',
    'bg-rose-50 text-rose-600 border-rose-100',
    'bg-emerald-50 text-emerald-600 border-emerald-100',
    'bg-sky-50 text-sky-600 border-sky-100',
  ];
  return styles[index % styles.length];
}

export function getRegistrationStatusMeta(status) {
  switch (status) {
    case 'open':
      return { label: 'Open', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    case 'full':
      return { label: 'Full', className: 'bg-rose-50 text-rose-700 border-rose-200' };
    case 'deadline_passed':
      return { label: 'Deadline Passed', className: 'bg-amber-50 text-amber-700 border-amber-200' };
    case 'cancelled':
      return { label: 'Cancelled', className: 'bg-slate-100 text-slate-600 border-slate-300' };
    case 'past':
      return { label: 'Past Event', className: 'bg-slate-100 text-slate-600 border-slate-200' };
    default:
      return { label: status || 'Unknown', className: 'bg-slate-100 text-slate-600 border-slate-200' };
  }
}

export function getMonogramColor(category = '') {
  const map = {
    Technology: 'bg-rose-600',
    Cultural: 'bg-rose-600',
    Workshop: 'bg-emerald-600',
    Hackathon: 'bg-violet-600',
    Sports: 'bg-orange-500',
    Career: 'bg-cyan-600',
    Arts: 'bg-pink-600',
    Science: 'bg-teal-600',
    Seminar: 'bg-amber-600',
  };
  return map[category] || 'bg-rose-600';
}

export function relativeTime(dateInput) {
  const diff = Date.now() - new Date(dateInput).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return formatReadableDate(dateInput);
}
