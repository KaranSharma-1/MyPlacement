import { useContext } from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import './DashboardLayout.css';

// Wraps every authenticated route (student and recruiter dashboards).
// The actual page content renders via <Outlet /> based on the matched route.
function DashboardLayout() {
  const { user } = useContext(AuthContext);
  const location = useLocation();

  // No user (never logged in, or just logged out) — send to Login,
  // remembering the page they asked for so Login can return them to it.
  // Since this check re-runs on every render, logging out from the Sidebar
  // while on any dashboard page redirects here automatically too.
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <main className="dashboard-content">
        <Outlet />
      </main>
    </div>
  );
}

export default DashboardLayout;