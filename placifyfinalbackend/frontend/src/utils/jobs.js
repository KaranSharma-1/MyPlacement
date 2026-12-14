// Turns a job from the backend (stipend as a number, deadline as 2026-11-20) into the shape
// the pages already display (stipend as "₹1,50,000/mo", deadline as "Nov 20, 2026").
// Doing it in ONE place means no page has to know how the database stores things.
import { formatDate } from './dates';

// 150000 -> "₹1,50,000/mo" (en-IN groups digits the Indian way). 0 means not disclosed.
export const formatStipend = (amount) =>
  Number(amount) > 0 ? `₹${Number(amount).toLocaleString('en-IN')}/mo` : 'Not disclosed';

export function toFrontendJob(apiJob) {
  return {
    ...apiJob,
    stipend: formatStipend(apiJob.stipend),
    deadline: formatDate(apiJob.deadline)
  };
}
