import { useContext, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { AuthContext } from '../context/AuthContext';
import { fetchJobsData, fetchApplications } from '../store/jobsSlice';
import Loader from './Loader';
import ErrorMessage from './ErrorMessage';

// A "layout route" for every page that needs the jobs and applications data (see App.jsx).
// It loads them once, shows the Loader while waiting and an error with a Retry button if
// loading fails. Only when the data is ready does it render the actual page through
// <Outlet />, so the pages themselves never have to worry about loading or error states.
function JobsGate() {
  const dispatch = useDispatch();
  const { user } = useContext(AuthContext);
  const { status, error, applicationsFor, applicationsStatus, applicationsError } = useSelector(
    (state) => state.jobs
  );

  // Applications belong to one person. If the saved ones are for someone else (or nobody),
  // they must be loaded again for the user who is logged in now.
  const needsApplications = Boolean(user) && applicationsFor !== user.id;

  useEffect(() => {
    // Only the very first visit fetches the jobs; later visits reuse the data in the store.
    if (status === 'idle') dispatch(fetchJobsData());
    if (needsApplications && applicationsStatus !== 'loading' && applicationsStatus !== 'failed') {
      dispatch(fetchApplications(user));
    }
  }, [status, needsApplications, applicationsStatus, user, dispatch]);

  if (status === 'failed') {
    return (
      <div style={{ padding: '24px' }}>
        <ErrorMessage message={error} onRetry={() => dispatch(fetchJobsData())} />
      </div>
    );
  }
  if (needsApplications && applicationsStatus === 'failed') {
    return (
      <div style={{ padding: '24px' }}>
        <ErrorMessage
          message={applicationsError}
          onRetry={() => dispatch(fetchApplications(user))}
        />
      </div>
    );
  }

  // 'idle' is the instant before the effect above starts the request.
  if (status === 'idle' || status === 'loading' || needsApplications) {
    return <Loader message="Loading..." />;
  }

  return <Outlet />;
}

export default JobsGate;
