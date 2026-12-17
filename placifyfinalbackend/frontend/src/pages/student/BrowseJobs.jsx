import { useState, useContext, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { applyToJob, hasApplied } from '../../store/jobsSlice';
import { isJobOpen } from '../../utils/dates';
import { plural } from '../../utils/text';
import ErrorMessage from '../../components/ErrorMessage';
import '../../components/Feedback.css';
import { AuthContext } from '../../context/AuthContext';
import { StudentProfileContext } from '../../context/StudentProfileContext';
import JobCard from '../../components/JobCard';
import './BrowseJobs.css';
import Icon from '../../components/Icon';

export default function BrowseJobs() {
  const { jobs, applications } = useSelector((state) => state.jobs);
  const dispatch = useDispatch();
  const { user } = useContext(AuthContext);
  const { profile } = useContext(StudentProfileContext);

  // Search and filter live in the URL (?q=react&type=Internship) instead of  useState,
  // so a filtered list can be refreshed, bookmarked, or reached with the Back button  .
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('q') || '';
  const filter = searchParams.get('type') || 'All';

  // Updates one URL parameter and keeps the others. An empty/default value removes it from the URL.
  const updateParam = (key, value, defaultValue = '') => {
    const next = new URLSearchParams(searchParams);
    if (value === defaultValue) next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace: true }); // replace: typing doesn't add a history entry per letter
  };

  const [applyingId, setApplyingId] = useState(null);
  const [applyError, setApplyError] = useState(null); // { job, message } so Retry knows which job to re-apply to
  const [successMessage, setSuccessMessage] = useState('');

  // useMemo: these lists are only recalculated when the jobs or the search/filter change,
  // NOT every time something unrelated (like the "Applying..." state) re-renders the page.
  // Students should only see postings recruiters have left open.
  const activeJobs = useMemo(() => jobs.filter(isJobOpen), [jobs]);

  const filteredJobs = useMemo(
    () =>
      activeJobs.filter((job) => {
        const matchSearch =
          job.title.toLowerCase().includes(search.toLowerCase()) ||
          job.company.toLowerCase().includes(search.toLowerCase());
        const matchType = filter === 'All' || job.type === filter;
        return matchSearch && matchType;
      }),
    [activeJobs, search, filter]
  );

  const stats = useMemo(
    () => ({
      total: activeJobs.length,
      fullTime: activeJobs.filter((j) => j.type === 'Full-time').length,
      partTime: activeJobs.filter((j) => j.type === 'Part-time').length,
      internships: activeJobs.filter((j) => j.type === 'Internship').length
    }),
    [activeJobs]
  );

  // Sends the application to the server (it shows up in MyApplications and for the recruiter).
  // useCallback keeps the SAME function between renders, so the memoized JobCards don't see a
  // "new" onApply prop every time and re-render for nothing.
  const handleApply = useCallback(
    async (job) => {
      setApplyingId(job.id);
      setApplyError(null);
      setSuccessMessage('');
      try {
        // .unwrap() makes a refused application throw, so the catch below shows the server's message
        await dispatch(applyToJob({ jobId: job.id, user })).unwrap();
        setSuccessMessage(`Application submitted for ${job.title} at ${job.company}.`);
      } catch (error) {
        setApplyError({ job, message: error.message });
      } finally {
        setApplyingId(null); // runs on success AND failure, so the button never stays stuck
      }
    },
    [dispatch, user]
  );

  return (
    <div className="browse-jobs">
      <div className="page-header">
        <div>
          <h1>Browse Jobs</h1>
          <p>Find your next opportunity</p>
        </div>
        <div className="header-stats">
          <span>{plural(stats.total, 'Job')}</span>
          <span>{stats.fullTime} Full-time</span>
          {stats.partTime > 0 && <span>{stats.partTime} Part-time</span>}
          <span>{plural(stats.internships, 'Internship')}</span>
        </div>
      </div>

      {successMessage && (
        <div className="success-message">
          <Icon name="success" /> {successMessage}
        </div>
      )}
      {applyError && (
        <ErrorMessage message={applyError.message} onRetry={() => handleApply(applyError.job)} />
      )}

      <div className="filters">
        <div className="search-wrapper">
          <span className="search-icon">
            <Icon name="search" />
          </span>
          <input
            type="text"
            placeholder="Search jobs or companies..."
            value={search}
            onChange={(e) => updateParam('q', e.target.value)}
          />
          {search && (
            <button className="clear-btn" onClick={() => updateParam('q', '')}>
              <Icon name="close" />
            </button>
          )}
        </div>
        <select value={filter} onChange={(e) => updateParam('type', e.target.value, 'All')}>
          <option value="All">All Types</option>
          <option value="Full-time">Full-time</option>
          <option value="Part-time">Part-time</option>
          <option value="Internship">Internship</option>
        </select>
      </div>

      <div className="results-count">
        Showing <strong>{filteredJobs.length}</strong> of {plural(activeJobs.length, 'job')}
      </div>

      <div className="jobs-grid">
        {filteredJobs.length > 0 ? (
          filteredJobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              applied={hasApplied(applications, job.id, user?.email)}
              applying={applyingId === job.id}
              studentSkills={profile.skills}
              onApply={handleApply}
            />
          ))
        ) : (
          <div className="browse-empty card">
            <span className="empty-icon">
              <Icon name="search" />
            </span>
            <h3>No jobs found</h3>
            <p>Try adjusting your search or filter</p>
            <button className="btn btn-secondary" onClick={() => setSearchParams({})}>
              Clear Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
