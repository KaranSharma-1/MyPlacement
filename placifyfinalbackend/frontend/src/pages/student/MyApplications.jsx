import { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { AuthContext } from '../../context/AuthContext';
import './MyApplications.css';
import Icon from '../../components/Icon';

export default function MyApplications() {
  const navigate = useNavigate();
  const { applications, jobs } = useSelector((state) => state.jobs);
  const { user } = useContext(AuthContext);
  const [filter, setFilter] = useState('All');
  const [selectedAppId, setSelectedAppId] = useState(null);
  const [showContactNote, setShowContactNote] = useState(false);

  // Applications only store jobId — pull title/company/logo from the matching
  // job so this page always reflects the job's current details, not a stale copy.
  const myApplications = applications
    .filter((app) => app.studentEmail === user?.email)
    .map((app) => {
      const job = jobs.find((j) => j.id === app.jobId) || {};
      return {
        id: app.id,
        title: job.title || 'Job no longer available',
        company: job.company || '—',
        logo: job.logo || 'pin',
        appliedDate: app.appliedDate,
        status: app.status
      };
    });

  // Derived live from myApplications (itself derived live from context), not
  // a stale snapshot — if this application's status changes while the modal
  // is open, it reflects that immediately.
  const selectedApp = myApplications.find((a) => a.id === selectedAppId) || null;

  const filteredApps = myApplications.filter((app) => filter === 'All' || app.status === filter);

  // Mapped to your global index.css color tokens
  const getStatusInfo = (status) => {
    const map = {
      Applied: { class: 'status-pending', icon: 'hourglass', label: 'Applied' },
      Shortlisted: { class: 'status-accent', icon: 'star', label: 'Shortlisted' },
      Rejected: { class: 'status-danger', icon: 'rejected', label: 'Rejected' }
    };
    return map[status] || { class: 'status-pending', icon: 'pin', label: status };
  };

  const stats = {
    total: myApplications.length,
    applied: myApplications.filter((a) => a.status === 'Applied').length,
    shortlisted: myApplications.filter((a) => a.status === 'Shortlisted').length,
    rejected: myApplications.filter((a) => a.status === 'Rejected').length
  };

  return (
    <div className="my-applications">
      <div className="page-header">
        <div>
          <h1>My Applications</h1>
          <p>Track and manage your job applications</p>
        </div>
        <div className="header-stats card">
          <div className="stat-item">
            <span className="stat-number">{stats.total}</span>
            <span className="stat-label">Total</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{stats.applied}</span>
            <span className="stat-label">Applied</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{stats.shortlisted}</span>
            <span className="stat-label">Shortlisted</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{stats.rejected}</span>
            <span className="stat-label">Rejected</span>
          </div>
        </div>
      </div>

      <div className="filters">
        <div className="filter-buttons">
          {['All', 'Applied', 'Shortlisted', 'Rejected'].map((status) => (
            <button
              key={status}
              className={`filter-btn ${filter === status ? 'active' : ''}`}
              onClick={() => setFilter(status)}
            >
              {status === 'All' ? (
                'All'
              ) : (
                <>
                  <Icon name={getStatusInfo(status).icon} /> {status}
                </>
              )}
            </button>
          ))}
        </div>
        <div className="results-count">
          {filteredApps.length} application{filteredApps.length !== 1 ? 's' : ''}
        </div>
      </div>

      <div className="applications-grid">
        {filteredApps.length > 0 ? (
          filteredApps.map((app) => {
            const status = getStatusInfo(app.status);
            return (
              <div key={app.id} className="application-card card">
                <div className="app-header">
                  <div className="app-logo">
                    <Icon name={app.logo} />
                  </div>
                  <div className="app-title">
                    <h3>{app.title}</h3>
                    <p className="company">{app.company}</p>
                  </div>
                  <span className={`status-badge ${status.class}`}>
                    <Icon name={status.icon} /> {status.label}
                  </span>
                </div>

                <div className="app-body">
                  <div className="app-meta">
                    <div className="meta-item">
                      <span className="meta-icon">
                        <Icon name="calendar" />
                      </span>
                      <span>Applied {app.appliedDate}</span>
                    </div>
                  </div>
                  <div className="app-progress">
                    <div className="progress-track">
                      <div
                        className={`progress-fill ${status.class}`}
                        style={{
                          width:
                            app.status === 'Shortlisted'
                              ? '100%'
                              : app.status === 'Applied'
                                ? '50%'
                                : '0%'
                        }}
                      ></div>
                    </div>
                    <span className="progress-label">
                      {app.status === 'Shortlisted'
                        ? 'Shortlisted'
                        : app.status === 'Applied'
                          ? 'Applied'
                          : 'Rejected'}
                    </span>
                  </div>
                </div>

                <div className="app-footer">
                  <button
                    className="btn btn-secondary"
                    onClick={() => {
                      setSelectedAppId(app.id);
                      setShowContactNote(false);
                    }}
                  >
                    View Details
                  </button>
                  <button
                    className="btn btn-primary"
                    onClick={() => navigate('/student/browse-jobs')}
                  >
                    View Job →
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="empty-state card">
            <div className="empty-icon">
              <Icon name="inbox" />
            </div>
            {myApplications.length === 0 ? (
              <>
                <h3>You haven&apos;t applied to any jobs yet</h3>
                <p>Browse open jobs and apply — your applications will show up here.</p>
                <button
                  className="btn btn-primary"
                  onClick={() => navigate('/student/browse-jobs')}
                >
                  Browse Jobs
                </button>
              </>
            ) : (
              <>
                <h3>No applications found</h3>
                <p>No applications match this filter</p>
                <button className="btn btn-primary" onClick={() => setFilter('All')}>
                  Clear Filters
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {selectedApp && (
        <div className="modal-overlay" onClick={() => setSelectedAppId(null)}>
          <div className="modal-content card" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelectedAppId(null)}>
              <Icon name="close" />
            </button>
            <div className="modal-logo">
              <Icon name={selectedApp.logo} />
            </div>
            <h2>{selectedApp.title}</h2>
            <p className="modal-company">{selectedApp.company}</p>

            <div className="modal-grid">
              <div>
                <div className="modal-label">Status</div>
                <span className={`status-badge ${getStatusInfo(selectedApp.status).class}`}>
                  <Icon name={getStatusInfo(selectedApp.status).icon} /> {selectedApp.status}
                </span>
              </div>
              <div>
                <div className="modal-label">Applied On</div>
                <div className="modal-value">{selectedApp.appliedDate}</div>
              </div>
            </div>

            <div className="modal-notes">
              <div className="modal-label">Notes</div>
              <p>
                Your application is currently being reviewed by the hiring team. We&apos;ll notify
                you of any updates.
              </p>
            </div>

            <div className="modal-actions">
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setSelectedAppId(null);
                  setShowContactNote(false);
                }}
              >
                Close
              </button>
              <button className="btn btn-primary" onClick={() => setShowContactNote(true)}>
                Contact HR
              </button>
            </div>
            {showContactNote && (
              <p className="contact-note">Contacting HR directly is coming soon.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
