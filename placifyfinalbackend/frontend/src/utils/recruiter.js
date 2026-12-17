// Mock stand-in for "which jobs belong to this recruiter".
// There is no database yet, so a job belongs to a recruiter when its company name matches theirs.
// With the real backend this becomes a recruiter id on each job (jobs.recruiter_id in MySQL) and
// only these helpers change — the pages keep calling them the same way.

// Same company ignoring capital letters and extra spaces ("TechCorp " === "techcorp").
export const sameCompany = (a, b) =>
  String(a ?? '')
    .trim()
    .toLowerCase() ===
  String(b ?? '')
    .trim()
    .toLowerCase();

// Only this company's jobs. A recruiter with no company name yet owns nothing.
export function jobsOfCompany(jobs, companyName) {
  if (!String(companyName ?? '').trim()) return [];
  return jobs.filter((job) => sameCompany(job.company, companyName));
}

// Only the applications made to the given jobs.
export function applicationsForJobs(applications, jobs) {
  const jobIds = jobs.map((job) => job.id);
  return applications.filter((application) => jobIds.includes(application.jobId));
}
