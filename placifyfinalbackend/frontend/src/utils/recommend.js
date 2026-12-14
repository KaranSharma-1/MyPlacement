import { isJobOpen } from './dates';

// Skill matching, case-insensitive: "react" matches "React".
const clean = (skill) => String(skill).trim().toLowerCase();

// Compares a student's skills with the skills a job asks for.
// Returns which ones match, which are missing, and the match as a percentage of the job's skills.
export function matchJob(studentSkills = [], jobSkills = []) {
  const mine = new Set(studentSkills.map(clean));
  const matched = jobSkills.filter(skill => mine.has(clean(skill)));
  const missing = jobSkills.filter(skill => !mine.has(clean(skill)));
  const percent = jobSkills.length > 0 ? Math.round((matched.length / jobSkills.length) * 100) : 0;
  return { matched, missing, percent };
}

// Open jobs that share at least one skill with the student, best match first.
// Jobs that list no skills can't be matched, so they are left out.
export function recommendJobs(jobs, studentSkills) {
  return jobs
    .filter(isJobOpen)
    .map(job => ({ job, ...matchJob(studentSkills, job.skills) }))
    .filter(result => result.matched.length > 0)
    .sort((a, b) => b.percent - a.percent || b.matched.length - a.matched.length);
}