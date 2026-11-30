export function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
}

export function formatDate(dateInput) {
  if (!dateInput) return '-';
  const iso = typeof dateInput === 'string' ? dateInput : new Date(dateInput).toISOString();
  const datePart = iso.slice(0, 10);
  const [year, month, day] = datePart.split('-').map(Number);
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function getDateStr(dateInput) {
  if (!dateInput) return '';
  if (typeof dateInput === 'string') return dateInput.slice(0, 10);
  return new Date(dateInput).toISOString().slice(0, 10);
}

/**
 * Returns today's YYYY-MM-DD in IST (+05:30) or local clinic day.
 */
export function getTodayDateStr() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTomorrowDateStr() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getRoleHomePath(role) {
  switch (role) {
    case 'admin':
      return '/admin/analytics';
    case 'doctor':
      return '/doctor/dashboard';
    case 'receptionist':
      return '/reception/queue';
    case 'patient':
    default:
      return '/patient/dashboard';
  }
}

export function getErrorMessage(err, fallback = 'Something went wrong') {
  return err?.response?.data?.message || err?.message || fallback;
}
