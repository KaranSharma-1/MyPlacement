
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
