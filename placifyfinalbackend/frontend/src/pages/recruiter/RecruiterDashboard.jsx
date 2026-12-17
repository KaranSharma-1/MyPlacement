import { useState, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { CompanyContext } from '../../context/CompanyContext';
import { jobsOfCompany, applicationsForJobs } from '../../utils/recruiter';
import { plural } from '../../utils/text';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import './RecruiterDashboard.css';
import Icon from '../../components/Icon';

export default function RecruiterDashboard() {
  const { user } = useContext(AuthContext);
  const { jobs: allJobs, applications: allApplications } = useSelector((state) => state.jobs);
  const { company } = useContext(CompanyContext);

  // A recruiter only sees their own company's jobs and the applications made to them.
  const jobs = jobsOfCompany(allJobs, company.companyName);
  const applications = applicationsForJobs(allApplications, jobs);
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [filter, setFilter] = useState('All');

  // Applicant counts live in the Redux store's `applications` array, linked by
  // jobId — same helper pattern as ManageJobs.jsx.
  const applicantsFor = (jobId) => applications.filter((a) => a.jobId === jobId).length;

  const filteredJobs = jobs.filter((job) => filter === 'All' || job.status === filter);
  const activeCount = jobs.filter((j) => j.status === 'Active').length;
  const totalApplicants = applications.length;
  const shortlistedCount = applications.filter((a) => a.status === 'Shortlisted').length;

  // Share of all applicants that were shortlisted ('—' while there are no applicants yet).
  const shortlistRate =
    totalApplicants > 0 ? `${Math.round((shortlistedCount / totalApplicants) * 100)}%` : '—';

  // variant maps to a .stat--* rule in the CSS — no hex colors in JS.
  const stats = [
    { icon: 'clipboard', label: 'Active Jobs', value: activeCount, variant: 'primary' },
    { icon: 'users', label: 'Total Applicants', value: totalApplicants, variant: 'success' },
    { icon: 'star', label: 'Shortlisted', value: shortlistedCount, variant: 'warning' },
    { icon: 'trend', label: 'Shortlist Rate', value: shortlistRate, variant: 'muted' }
  ];

  return (
    <div className="recruiter-dashboard">
      {/* Header */}
      <div className="header">
        <div className="greeting">
          <div className="avatar">
            <Icon name="building" />
          </div>
          <div>
            <h1>Welcome back, {user?.name || 'Recruiter'}!</h1>
            <p>Manage your corporate job openings and review candidate pipelines.</p>
          </div>
        </div>
        <div className="tabs">
          {['overview', 'jobs'].map((tab) => (
            <button
              key={tab}
              className={`tab ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab === 'overview' ? (
                <>
                  <Icon name="dashboard" /> Overview
                </>
              ) : (
                <>
                  <Icon name="clipboard" /> Posted Jobs ({jobs.length})
                </>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="actions">
        <button className="action primary" onClick={() => navigate('/recruiter/post-job')}>
          <Icon name="plus" /> Post New Job
        </button>
        <button className="action" onClick={() => navigate('/recruiter/company-profile')}>
          <Icon name="building" /> Edit Company Profile
        </button>
        <button className="action" onClick={() => setActiveTab('jobs')}>
          <Icon name="users" /> View All Applicants
        </button>
      </div>

      {/* Stats */}
      <div className="stats">
        {stats.map((stat) => (
          <div key={stat.label} className={`stat stat--${stat.variant}`}>
            <div className="stat-icon">
              <Icon name={stat.icon} />
            </div>
            <div>
              <div className="stat-label">{stat.label}</div>
              <div className="stat-value">{stat.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Content */}
      {activeTab === 'overview' && (
        <div className="section">
          <div className="section-header">
            <h2>
              <Icon name="pin" /> Active Openings Overview
            </h2>
            <button className="view-all" onClick={() => setActiveTab('jobs')}>
              View All →
            </button>
          </div>
          {jobs.filter((j) => j.status === 'Active').length === 0 && (
            <div className="empty">
              <Icon name="inbox" />{' '}
              {!company.companyName.trim()
                ? 'Add your company name in Company Profile to see your jobs.'
                : jobs.length === 0
                  ? "You haven't posted any jobs yet."
                  : 'No active openings right now.'}
            </div>
          )}
          {jobs
            .filter((j) => j.status === 'Active')
            .map((job) => (
              <div key={job.id} className="item" onClick={() => navigate('/recruiter/manage-jobs')}>
                <div>
                  <h3>{job.title}</h3>
                  <span className="muted">
                    {job.type} • Deadline: {job.deadline}
                  </span>
                </div>
                <div className="status-group">
                  <span className="status status-active">
                    <Icon name="users" /> {plural(applicantsFor(job.id), 'Applicant')}
                  </span>
                  <span className="muted small">{job.stipend}</span>
                </div>
              </div>
            ))}
        </div>
      )}

      {activeTab === 'jobs' && (
        <div className="section">
          <div className="section-header">
            <h2>
              <Icon name="clipboard" /> All Corporate Openings
            </h2>
            <div className="filters">
              {['All', 'Active', 'Closed'].map((f) => (
                <button
                  key={f}
                  className={`filter ${filter === f ? 'active' : ''}`}
                  onClick={() => setFilter(f)}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
          {filteredJobs.length > 0 ? (
            filteredJobs.map((job) => (
              <div key={job.id} className="item">
                <div>
                  <h3>{job.title}</h3>
                  <span className="muted">
                    {job.type} • Deadline: {job.deadline}
                  </span>
                </div>
                <div className="status-group">
                  <span
                    className={`status ${job.status === 'Active' ? 'status-active' : 'status-closed'}`}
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
                  <span className="muted small">{plural(applicantsFor(job.id), 'Candidate')}</span>
                </div>
              </div>
            ))
          ) : (
            <div className="empty">
              <Icon name="inbox" /> No openings found for status &quot;{filter}&quot;
            </div>
          )}
        </div>
      )}
    </div>
  );
}
