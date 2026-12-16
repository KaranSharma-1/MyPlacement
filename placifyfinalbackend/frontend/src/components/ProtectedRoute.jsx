import { useContext } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

function ProtectedRoute({ children, allowedRoles }) {
  const { user } = useContext(AuthContext);
  const location = useLocation();

  // If not logged in, send them to login and remember the page they wanted,
  // so Login can bring them back here after they sign in .
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // If they are logged in but have the wrong role (e.g. Student trying to access Recruiter page)
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Send them to their own dashboard
    return <Navigate to={`/${user.role}/dashboard`} replace />;
  }

  // If everything checks out, render the page
  return children;
}

export default ProtectedRoute;