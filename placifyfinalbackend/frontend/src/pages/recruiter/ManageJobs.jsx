import { useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { CompanyContext } from '../../context/CompanyContext';
import { jobsOfCompany, applicationsForJobs } from '../../utils/recruiter';
import { toggleJobStatus, updateApplicationStatus, autoShortlist } from '../../store/jobsSlice';
import { AuthContext } from '../../context/AuthContext';
import { matchJob } from '../../utils/recommend';
import { getResume } from '../../utils/resumes';
import InlineMessage from '../../components/InlineMessage';
import './ManageJobs.css';
import Icon from '../../components/Icon';

const STATUS_FILTERS = ['All', 'Active', 'Closed'];

// Shows the profile the student submitted with their application.
function ApplicantProfile({ applicant, job }) {
  const profile = applicant.profile;
  if (!profile) {
    return (
      <div className="mj-profile">No profile details were submitted with this application.</div>
    );
  }

  const show = (value) => (String(value).trim() ? value : 'Not provided');
  const { matched, missing } = matchJob(profile.skills, job.skills);
  const resume = getResume(applicant.studentEmail); // the stored file, if the student uploaded one

  return (
    <div className="mj-profile">
      <div className="mj-profile-grid">
        <div>
          <span>Email</span>
          {applicant.studentEmail}
        </div>
        <div>
          <span>Phone</span>
          {show(profile.phone)}
        </div>
        <div>
          <span>Enrollment No.</span>
          {show(profile.enrollmentNo)}
        </div>
        <div>
          <span>Branch</span>
          {show(profile.branch)}
        </div>
        <div>
          <span>Batch</span>
          {show(profile.batch)}
        </div>
        <div>
          <span>CGPA</span>
          {show(profile.cgpa)}
        </div>
        <div>
          <span>Resume</span>
          {resume ? (
            <a href={resume.dataUrl} download={resume.name}>
              <Icon name="download" /> Download {resume.name}
            </a>
          ) : (
            show(profile.resumeFileName)
          )}
        </div>
        <div>
          <span>Portfolio</span>
          {profile.portfolio.trim() ? (
            <a href={profile.portfolio} target="_blank" rel="noreferrer">
              {profile.portfolio}
            </a>
          ) : (
            'Not provided'
          )}
        </div>
      </div>

      <div className="mj-profile-skills">
        <span>Skills</span>
        {profile.skills.length > 0
          ? profile.skills.map((skill) => <em key={skill}>{skill}</em>)
          : 'None listed'}
      </div>

      {job.skills && job.skills.length > 0 && (
        <p className="mj-profile-match">
          Matches {matched.length} of {job.skills.length} required skills
          {missing.length > 0 && ` · missing: ${missing.join(', ')}`}
        </p>
      )}
    </div>
  );
}

function ManageJobs() {
  const { jobs: allJobs, applications: allApplications } = useSelector((state) => state.jobs);
  const { company } = useContext(CompanyContext);
  const { user } = useContext(AuthContext);
  const dispatch = useDispatch();

  // A recruiter only sees their own company's jobs and the applications made to them.
  const jobs = jobsOfCompany(allJobs, company.companyName);
  const applications = applicationsForJobs(allApplications, jobs);
  const [filter, setFilter] = useState('All');
  const [selectedJobId, setSelectedJobId] = useState(null);
  const [openProfileId, setOpenProfileId] = useState(null); // which applicant's profile is expanded
  const [toggleError, setToggleError] = useState('');
  const [autoMessage, setAutoMessage] = useState('');

  // Shortlist / Reject one applicant on the server (a stored procedure checks and logs the change).
  const handleStatus = async (applicationId, newStatus) => {
    setToggleError('');
    try {
      await dispatch(updateApplicationStatus({ applicationId, newStatus })).unwrap();
    } catch (error) {
      setToggleError(error.message);
    }
  };

  // Auto-shortlist: the server shortlists every 'Applied' student with CGPA >= 7 and >= 50% skill match.
  const handleAutoShortlist = async (jobId) => {
    setToggleError('');
    setAutoMessage('');
    try {
      const count = await dispatch(
        autoShortlist({ jobId, minMatch: 50, minCgpa: 7, user })
      ).unwrap();
      setAutoMessage(
        count === 1 ? '1 applicant was shortlisted.' : `${count} applicants were shortlisted.`
      );
    } catch (error) {
      setToggleError(error.message);
    }
  };

  // Open/close a job on the server; show a message if it fails (e.g. server offline).
  const handleToggle = async (jobId) => {
    setToggleError('');
    try {
      await dispatch(toggleJobStatus(jobId)).unwrap();
    } catch (error) {
      setToggleError(error.message);
    }
  };

  const filteredJobs = jobs.filter((job) => filter === 'All' || job.status === filter);
  const selectedJob = jobs.find((job) => job.id === selectedJobId) || null;

  // Applicants for a job live in the Redux store's `applications` array, linked
  // by jobId — not nested on the job itself, since one job can have many.
  const applicantsFor = (jobId) => applications.filter((a) => a.jobId === jobId);

  const closeModal = () => {
    setSelectedJobId(null);
    setOpenProfileId(null);
  };

  // Nothing to manage yet: say why, and point to the next step.
  if (jobs.length === 0) {
    const hasCompany = Boolean(company.companyName.trim());
    return (
      <div className="manage-jobs">
        <div className="manage-jobs-header">
          <div>
            <h1>Manage Jobs</h1>
            <p>Review your postings and their applicants</p>
          </div>
        </div>
        <div className="mj-empty card">
          <p>
            <Icon name="inbox" />{' '}
            {hasCompany
              ? "You haven't posted any jobs yet."
              : 'Add your company name first — jobs are listed under your company.'}
          </p>
          <Link
            className="btn btn-primary"
            to={hasCompany ? '/recruiter/post-job' : '/recruiter/company-profile'}
          >
            {hasCompany ? 'Post a Job' : 'Open Company Profile'}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="manage-jobs">
      <div className="manage-jobs-header">
        <div>
          <h1>Manage Jobs</h1>
          <p>Review your postings and their applicants</p>
        </div>
        <div className="manage-jobs-filters">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f}
              className={`mj-filter ${filter === f ? 'active' : ''}`}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
      </div>
      {toggleError && <InlineMessage type="error">{toggleError}</InlineMessage>}

      <div className="mj-list">
        {filteredJobs.length > 0 ? (
          filteredJobs.map((job) => (
            <div key={job.id} className="mj-card card">
              <div className="mj-card-top">
                <div>
                  <h3>{job.title}</h3>
                  <span className="mj-meta">
                    {job.type} • {job.location} • Deadline: {job.deadline}
                  </span>
                </div>
                <span
                  className={`mj-status ${job.status === 'Active' ? 'mj-status-active' : 'mj-status-closed'}`}
                >
                  {job.status === 'Active' ? (
                    <>
                      <Icon name="dot-green" /> Active
                    </>
                  ) : (
                    <>
                      <Icon name="dot-red" /> Closed
                    </>
                  )}
                </span>
              </div>

              <div className="mj-card-bottom">
                <span className="mj-applicant-count">
                  <Icon name="users" /> {applicantsFor(job.id).length} applicant
                  {applicantsFor(job.id).length !== 1 ? 's' : ''}
                </span>
                <div className="mj-actions">
                  <button
                    className="btn btn-secondary"
                    onClick={() => {
                      setSelectedJobId(job.id);
                      setOpenProfileId(null);
                    }}
                  >
                    View Applicants
                  </button>
                  <button className="btn btn-secondary" onClick={() => handleToggle(job.id)}>
                    {job.status === 'Active' ? 'Close Job' : 'Reopen Job'}
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="mj-empty card">
            <Icon name="inbox" /> No jobs found for &quot;{filter}&quot;
          </div>
        )}
      </div>

      {selectedJob && (
        <div className="mj-modal-overlay" onClick={closeModal}>
          <div className="mj-modal card" onClick={(e) => e.stopPropagation()}>
            <div className="mj-modal-header">
              <div>
                <h2>{selectedJob.title}</h2>
                <span className="mj-meta">
                  {applicantsFor(selectedJob.id).length} applicant
                  {applicantsFor(selectedJob.id).length !== 1 ? 's' : ''}
                </span>
              </div>
              <button className="mj-modal-close" onClick={closeModal}>
                <Icon name="close" />
              </button>
            </div>

            <div className="mj-auto">
              <button
                className="btn btn-secondary mj-small-btn"
                onClick={() => handleAutoShortlist(selectedJob.id)}
              >
                Auto-shortlist (CGPA 7+ and 50%+ skills)
              </button>
              {autoMessage && <span className="mj-meta">{autoMessage}</span>}
            </div>
            {toggleError && <InlineMessage type="error">{toggleError}</InlineMessage>}

            <div className="mj-applicant-list">
              {applicantsFor(selectedJob.id).length > 0 ? (
                applicantsFor(selectedJob.id).map((applicant) => (
                  <div key={applicant.id} className="mj-applicant">
                    <div>
                      <h4>{applicant.studentName}</h4>
                      <span className="mj-meta">Applied {applicant.appliedDate}</span>
                    </div>
                    <div className="mj-applicant-actions">
                      <span className={`mj-status mj-status-${applicant.status.toLowerCase()}`}>
                        {applicant.status}
                      </span>
                      <button
                        className="btn btn-secondary mj-small-btn"
                        onClick={() =>
                          setOpenProfileId(openProfileId === applicant.id ? null : applicant.id)
                        }
                      >
                        {openProfileId === applicant.id ? 'Hide Profile' : 'View Profile'}
                      </button>
                      <button
                        className="btn btn-secondary mj-small-btn"
                        onClick={() => handleStatus(applicant.id, 'Shortlisted')}
                        disabled={applicant.status === 'Shortlisted'}
                      >
                        Shortlist
                      </button>
                      <button
                        className="btn btn-secondary mj-small-btn"
                        onClick={() => handleStatus(applicant.id, 'Rejected')}
                        disabled={applicant.status === 'Rejected'}
                      >
                        Reject
                      </button>
                    </div>

                    {openProfileId === applicant.id && (
                      <ApplicantProfile applicant={applicant} job={selectedJob} />
                    )}
                  </div>
                ))
              ) : (
                <div className="mj-empty-applicants">No applicants yet for this job.</div>
              )}
            </div>

            <div className="mj-modal-footer">
              <button className="btn btn-secondary" onClick={closeModal}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManageJobs;
