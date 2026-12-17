import { useState, useContext, useMemo } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { StudentProfileContext } from '../../context/StudentProfileContext';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { recommendJobs } from '../../utils/recommend';
import { profileStrength } from '../../utils/profile';
import './StudentDashboard.css';
import Icon from '../../components/Icon';

// className maps to a status-* rule in StudentDashboard.css (which uses index.css tokens).
// No hex colors here — keeps status colors in one place (CSS), not duplicated in JS.
// Icons match MyApplications.jsx so status looks the same across the whole app.
const STATUS = {
  Applied: { icon: 'hourglass', className: 'status-applied' },
  Shortlisted: { icon: 'star', className: 'status-shortlisted' },
  Rejected: { icon: 'rejected', className: 'status-rejected' }
};

export default function StudentDashboard() {
  const { user } = useContext(AuthContext);
  const { applications, jobs } = useSelector((state) => state.jobs);
  const { profile } = useContext(StudentProfileContext);
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [filter, setFilter] = useState('All');
  const [selectedId, setSelectedId] = useState(null);

  // Applications only store jobId — pull title/company/logo from the matching
  // job, same join used in MyApplications.jsx, so both pages agree.
  const APPLICATIONS = applications
    .filter((app) => app.studentEmail === user?.email)
    .map((app) => {
      const job = jobs.find((j) => j.id === app.jobId) || {};
      return {
        id: app.id,
        title: job.title || 'Job no longer available',
        company: job.company || '—',
        date: app.appliedDate,
        status: app.status
      };
    });

  // Derived live from APPLICATIONS, not a stale snapshot.
  const selected = APPLICATIONS.find((a) => a.id === selectedId) || null;

  // Recommended jobs: open jobs that share skills with the student's profile, best match first
  // (see utils/recommend.js). The student's skills come from StudentProfileContext.
  const recommendations = useMemo(
    () => recommendJobs(jobs, profile.skills).slice(0, 4),
    [jobs, profile.skills]
  );

  const filtered = APPLICATIONS.filter((app) => filter === 'All' || app.status === filter);
  const active = APPLICATIONS.filter((a) => a.status !== 'Rejected').length;
  const rejected = APPLICATIONS.filter((a) => a.status === 'Rejected').length;
  const shortlisted = APPLICATIONS.filter((a) => a.status === 'Shortlisted').length;

  // Real value from the saved profile (not a hardcoded number). Full name falls back to the
  // account name, exactly like the Profile page does, so both pages agree.
  const strength = profileStrength(
    { ...profile, fullName: profile.fullName || user?.name },
    Boolean(profile.resumeFileName)
  );

  const getStatus = (status) => STATUS[status] || { icon: 'pin', className: 'status-default' };

  // variant maps to a .stat--* rule in the CSS — same idea as STATUS above.
  const stats = [
    { icon: 'clipboard', label: 'Active Apps', value: active, variant: 'primary' },
    { icon: 'star', label: 'Shortlisted', value: shortlisted, variant: 'warning' },
    { icon: 'rejected', label: 'Rejected', value: rejected, variant: 'danger' },
    { icon: 'trend', label: 'Profile Strength', value: `${strength}%`, variant: 'muted' }
  ];

  return (
    <div className="student-dashboard">
      {/* Header */}
      <div className="header">
        <div className="greeting">
          <div className="avatar">
            <Icon name="wave" />
          </div>
          <div>
            <h1>Welcome back, {user?.name || 'Student'}!</h1>
            <p>Here&apos;s your placement readiness overview</p>
          </div>
        </div>
        <div className="tabs">
          {['overview', 'applications'].map((tab) => (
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
                  <Icon name="clipboard" /> Apps ({APPLICATIONS.length})
                </>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="actions">
        <button className="action primary" onClick={() => navigate('/student/profile')}>
          <Icon name="file" /> Update Profile
        </button>
        <button className="action" onClick={() => navigate('/student/profile')}>
          <Icon name="zap" /> Edit Skills
        </button>
        <button className="action" onClick={() => setActiveTab('applications')}>
          <Icon name="dashboard" /> Track Status
        </button>
        <button className="action" onClick={() => navigate('/student/browse-jobs')}>
          <Icon name="briefcase" /> Find Jobs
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
        <>
          <div className="section">
            <div className="section-header">
              <h2>
                <Icon name="pin" /> Recent Applications
              </h2>
              <button className="view-all" onClick={() => setActiveTab('applications')}>
                View All →
              </button>
            </div>
            {APPLICATIONS.length === 0 && (
              <div className="empty">
                <Icon name="inbox" /> No applications yet.{' '}
                <button className="view-all" onClick={() => navigate('/student/browse-jobs')}>
                  Browse jobs →
                </button>
              </div>
            )}
            {APPLICATIONS.slice(0, 3).map((app) => (
              <div key={app.id} className="item" onClick={() => setSelectedId(app.id)}>
                <div>
                  <h3>{app.title}</h3>
                  <span className="muted">
                    {app.company} • {app.date}
                  </span>
                </div>
                <div className="status-group">
                  <span className={`status ${getStatus(app.status).className}`}>
                    <Icon name={getStatus(app.status).icon} /> {app.status}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="section">
            <div className="section-header">
              <h2>
                <Icon name="briefcase" /> Recommended Jobs
              </h2>
              <button className="view-all" onClick={() => navigate('/student/browse-jobs')}>
                See All →
              </button>
            </div>
            {/* Static list for now — real recommendation logic (4-tier band system,
                per the master plan) comes later once the backend exists. */}
            <div className="jobs">
              {profile.skills.length === 0 && (
                <div className="empty">
                  <Icon name="zap" /> Add your skills to get job recommendations.{' '}
                  <button className="view-all" onClick={() => navigate('/student/profile')}>
                    Edit profile →
                  </button>
                </div>
              )}
              {profile.skills.length > 0 && recommendations.length === 0 && (
                <div className="empty">
                  <Icon name="inbox" /> No open jobs match your skills yet.{' '}
                  <button className="view-all" onClick={() => navigate('/student/browse-jobs')}>
                    Browse all jobs →
                  </button>
                </div>
              )}
              {recommendations.map(({ job, percent, matched }) => (
                <div
                  key={job.id}
                  className="job"
                  style={{ cursor: 'pointer' }}
                  onClick={() => navigate(`/student/browse-jobs/${job.id}`)}
                >
                  <div className="job-logo">
                    <Icon name={job.logo} />
                  </div>
                  <div>
                    <h3>{job.title}</h3>
                    <span className="muted">{job.company}</span>
                    <div className="tags">
                      <span className="tag">{job.type}</span>
                      <span className="tag">
                        <Icon name="location" /> {job.location}
                      </span>
                    </div>
                    <div className="match-skills">
                      <Icon name="check" /> {matched.join(', ')}
                    </div>
                  </div>
                  <div className="job-side">
                    <div className="job-stipend">{job.stipend}</div>
                    <span className="match-badge">{percent}% match</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {activeTab === 'applications' && (
        <div className="section">
          <div className="section-header">
            <h2>
              <Icon name="clipboard" /> All Applications
            </h2>
            <div className="filters">
              {['All', 'Applied', 'Shortlisted', 'Rejected'].map((f) => (
                <button
                  key={f}
                  className={`filter ${filter === f ? 'active' : ''}`}
                  onClick={() => setFilter(f)}
                >
                  {f === 'All' ? (
                    'All'
                  ) : (
                    <>
                      <Icon name={getStatus(f).icon} /> {f}
                    </>
                  )}
                </button>
              ))}
            </div>
          </div>
          {filtered.length > 0 ? (
            filtered.map((app) => (
              <div key={app.id} className="item" onClick={() => setSelectedId(app.id)}>
                <div>
                  <h3>{app.title}</h3>
                  <span className="muted">
                    {app.company} • {app.date}
                  </span>
                </div>
                <div className="status-group">
                  <span className={`status ${getStatus(app.status).className}`}>
                    <Icon name={getStatus(app.status).icon} /> {app.status}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <div className="empty">
              <Icon name="inbox" /> No applications found for &quot;{filter}&quot;
            </div>
          )}
        </div>
      )}

      {/* Modal */}
      {selected && (
        <div className="modal-overlay" onClick={() => setSelectedId(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>{selected.title}</h2>
                <span className="muted">{selected.company}</span>
              </div>
              <button className="modal-close" onClick={() => setSelectedId(null)}>
                <Icon name="close" />
              </button>
            </div>
            <div className="modal-body">
              <div className="modal-grid">
                <div>
                  <div className="modal-label">Status</div>
                  <span className={`status ${getStatus(selected.status).className}`}>
                    <Icon name={getStatus(selected.status).icon} /> {selected.status}
                  </span>
                </div>
                <div>
                  <div className="modal-label">Applied</div>
                  <div className="modal-value">{selected.date}</div>
                </div>
              </div>
              <div>
                <div className="modal-label">Notes</div>
                <p className="modal-feedback">
                  Your application is currently being reviewed by the hiring team. We&apos;ll notify
                  you of any updates.
                </p>
              </div>
            </div>
            <div className="modal-footer">
              <button className="modal-btn" onClick={() => setSelectedId(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
