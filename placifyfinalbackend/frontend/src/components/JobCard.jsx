import { memo } from 'react';
import { Link } from 'react-router-dom';
import { typeClass } from '../utils/text';
import { matchJob } from '../utils/recommend';
import Loader from './Loader';
import Icon from './Icon';

// One job card on the Browse Jobs page (its styles are in BrowseJobs.css).
//
// PERFORMANCE: memo() makes React skip re-rendering this card when its props are the same as
// last time. Without it, typing one letter in the search box, or clicking Apply on ONE job,
// re-rendered EVERY card on the page. For that to work, every prop has to be a plain value
// or a stable reference — see useCallback / useMemo in BrowseJobs.jsx.
function JobCard({ job, applied, applying, studentSkills, onApply }) {
  return (
    <div className="job-card card">
      <div className="job-card-top">
        <div className="job-logo">
          <Icon name={job.logo} />
        </div>
        <div className="job-main">
          <h3>{job.title}</h3>
          <p className="company">{job.company}</p>
        </div>
        <span className={`job-tag job-tag-${typeClass(job.type)}`}>{job.type}</span>
      </div>

      <div className="job-info">
        <span>
          <Icon name="location" /> {job.location}
        </span>
        <span>
          <Icon name="money" /> {job.stipend}
        </span>
        <span>
          <Icon name="calendar" /> Deadline: {job.deadline}
        </span>
      </div>

      {/* Skill match against the student's profile (only when both sides list skills) */}
      {studentSkills.length > 0 &&
        job.skills &&
        job.skills.length > 0 &&
        (() => {
          const { matched, percent } = matchJob(studentSkills, job.skills);
          return (
            <div className={`job-match ${matched.length > 0 ? 'job-match-good' : ''}`}>
              {percent}% skill match · {matched.length} of {job.skills.length} skills
            </div>
          );
        })()}

      <div className="job-actions">
        <Link className="btn btn-secondary" to={`/student/browse-jobs/${job.id}`}>
          View Details
        </Link>
        <button
          className="btn btn-primary"
          onClick={() => onApply(job)}
          disabled={applied || applying}
        >
          {applying ? (
            <Loader text="Applying..." />
          ) : applied ? (
            <>
              Applied <Icon name="check" />
            </>
          ) : (
            'Apply Now →'
          )}
        </button>
      </div>
    </div>
  );
}

export default memo(JobCard);
