import { useState, useContext } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { applyToJob, hasApplied } from '../../store/jobsSlice';
import { isDeadlinePassed } from '../../utils/dates';
import { typeClass } from '../../utils/text';
import { matchJob } from '../../utils/recommend';
import { StudentProfileContext } from '../../context/StudentProfileContext';
import Loader from '../../components/Loader';
import ErrorMessage from '../../components/ErrorMessage';
import '../../components/Feedback.css';
import { AuthContext } from '../../context/AuthContext';
import './JobDetails.css';
import Icon from '../../components/Icon';

// Route: /student/browse-jobs/:jobId  — one page per job.
export default function JobDetails() {
  // useParams reads the dynamic part of the URL. It is always a string, so convert before comparing with job.id.
  const { jobId } = useParams();
  const { jobs, applications } = useSelector((state) => state.jobs);
  const dispatch = useDispatch();
  const { user } = useContext(AuthContext);
  const { profile } = useContext(StudentProfileContext);
  const [isApplying, setIsApplying] = useState(false);
  const [applyError, setApplyError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const job = jobs.find((j) => j.id === Number(jobId));

  // Typed a wrong id in the URL (or the job no longer exists): show a friendly page instead of crashing.
  if (!job) {
    return (
      <div className="job-details">
        <div className="job-details-card card job-details-missing">
          <span className="empty-icon">
            <Icon name="search" />
          </span>
          <h2>Job not found</h2>
          <p>This job doesn&apos;t exist or was removed.</p>
          <Link className="btn btn-primary" to="/student/browse-jobs">
            Back to Browse Jobs
          </Link>
        </div>
      </div>
    );
  }

  const applied = hasApplied(applications, job.id, user?.email);
  const isClosed = job.status !== 'Active';
  const deadlinePassed = isDeadlinePassed(job.deadline);
  const cannotApply = isClosed || deadlinePassed;

  // `async`/`await` + try/catch/finally — same pattern as the Apply button on Browse Jobs.
  const handleApply = async () => {
    setIsApplying(true);
    setApplyError('');
    setSuccessMessage('');
    try {
      // .unwrap() makes a refused application throw, so the catch below shows the server's message
      await dispatch(applyToJob({ jobId: job.id, user })).unwrap();
      setSuccessMessage(`Application submitted for ${job.title} at ${job.company}.`);
    } catch (error) {
      setApplyError(error.message);
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div className="job-details">
      <Link className="back-link" to="/student/browse-jobs">
        ← Back to Browse Jobs
      </Link>

      <div className="job-details-card card">
        <div className="job-details-top">
          <div className="job-details-logo">
            <Icon name={job.logo} />
          </div>
          <div>
            <h1>{job.title}</h1>
            <p className="job-details-company">{job.company}</p>
          </div>
          <span className={`detail-tag detail-tag-${typeClass(job.type)}`}>{job.type}</span>
        </div>

        <div className="job-details-info">
          <span>
            <Icon name="location" /> {job.location}
          </span>
          <span>
            <Icon name="money" /> {job.stipend || 'Not disclosed'}
          </span>
          <span>
            <Icon name="calendar" /> Deadline: {job.deadline}
          </span>
          {job.openings && (
            <span>
              <Icon name="users" /> {job.openings} opening{job.openings === '1' ? '' : 's'}
            </span>
          )}
          <span className={cannotApply ? 'status-closed' : 'status-open'}>
            {isClosed ? 'Closed' : deadlinePassed ? 'Deadline passed' : 'Accepting applications'}
          </span>
        </div>

        <h3>About the role</h3>
        <p className="job-details-description">{job.description}</p>

        {job.skills &&
          job.skills.length > 0 &&
          (() => {
            const { matched, percent } = matchJob(profile.skills, job.skills);
            return (
              <>
                <h3>Required skills</h3>
                <div className="job-details-skills">
                  {job.skills.map((skill) => (
                    <span
                      key={skill}
                      className={`skill-pill ${matched.includes(skill) ? 'skill-pill-match' : ''}`}
                    >
                      {matched.includes(skill) && <Icon name="check" />}
                      {matched.includes(skill) ? ' ' : ''}
                      {skill}
                    </span>
                  ))}
                </div>
                {profile.skills.length > 0 ? (
                  <p className="skill-summary">
                    You match {matched.length} of {job.skills.length} required skills ({percent}%).
                  </p>
                ) : (
                  <p className="skill-summary">
                    <Link to="/student/profile">Add your skills to your profile</Link> to see how
                    well you match.
                  </p>
                )}
              </>
            );
          })()}

        {successMessage && (
          <div className="success-message">
            <Icon name="success" /> {successMessage}
          </div>
        )}
        {applyError && <ErrorMessage message={applyError} onRetry={handleApply} />}

        <button
          className="btn btn-primary job-details-apply"
          onClick={handleApply}
          disabled={applied || cannotApply || isApplying}
        >
          {isApplying ? (
            <Loader text="Applying..." />
          ) : cannotApply ? (
            'No longer accepting applications'
          ) : applied ? (
            <>
              Applied <Icon name="check" />
            </>
          ) : (
            'Apply Now'
          )}
        </button>
      </div>
    </div>
  );
}
