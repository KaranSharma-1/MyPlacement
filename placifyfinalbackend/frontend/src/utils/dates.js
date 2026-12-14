// Deadlines are stored as text like "Nov 20, 2026" (see PostJob's formatDeadline).
// Returns true once that day is over — the deadline day itself still counts as open.
export function isDeadlinePassed(deadline) {
  const date = new Date(deadline);
  if (Number.isNaN(date.getTime())) return false;   // unreadable text: don't block applying
  date.setHours(23, 59, 59, 999);                    // end of the deadline day
  return date < new Date();
}

// The database sends dates as "2026-11-20"; the app shows "Nov 20, 2026".
// Built from year/month/day parts on purpose: new Date("2026-11-20") is read as UTC midnight,
// which becomes the PREVIOUS day in any timezone behind UTC.
export function formatDate(isoDate) {
  if (!isoDate) return '';
  const [year, month, day] = String(isoDate).slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'short', day: '2-digit', year: 'numeric'
  });
}

// A job accepts applications only while the recruiter has it Active AND its deadline hasn't passed.
export const isJobOpen = (job) => job.status === 'Active' && !isDeadlinePassed(job.deadline);