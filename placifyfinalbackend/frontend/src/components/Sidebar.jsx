import { useContext, useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { ThemeContext } from '../context/ThemeContext';
import './Sidebar.css';
import Icon from './Icon';

function Sidebar() {
  const { user, logout } = useContext(AuthContext);
  const { theme, toggleTheme } = useContext(ThemeContext);
  const [isCollapsed, setIsCollapsed] = useState(false); // desktop: shrink to icons only
  const [isMenuOpen, setIsMenuOpen] = useState(false); // phone: show/hide the dropdown menu

  // If no user is found, don't render the sidebar (failsafe) .
  if (!user) return null;

  return (
    <aside
      className={`sidebar ${isCollapsed ? 'collapsed' : ''} ${isMenuOpen ? 'mobile-open' : ''}`}
    >
      <div className="sidebar-header">
        <Link to="/" className="sidebar-logo">
          Placify<span className="logo-dot">.</span>
        </Link>
        <button
          className="collapse-btn"
          onClick={() => setIsCollapsed(!isCollapsed)}
          aria-label="Toggle sidebar"
        >
          {isCollapsed ? '»' : '«'}
        </button>
        {/* Only visible on phones (see Sidebar.css) */}
        <button
          className="mobile-menu-btn"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          aria-label="Toggle menu"
          aria-expanded={isMenuOpen}
        >
          <Icon name={isMenuOpen ? 'close' : 'menu'} />
        </button>
      </div>

      <nav className="sidebar-nav" onClick={() => setIsMenuOpen(false)}>
        {user.role === 'student' ? (
          <>
            <NavLink to="/student/dashboard" className="sidebar-link">
              <span className="link-icon">
                <Icon name="dashboard" />
              </span>
              <span className="link-label">Dashboard</span>
            </NavLink>
            <NavLink to="/student/profile" className="sidebar-link">
              <span className="link-icon">
                <Icon name="user" />
              </span>
              <span className="link-label">My Profile</span>
            </NavLink>
            <NavLink to="/student/browse-jobs" className="sidebar-link">
              <span className="link-icon">
                <Icon name="briefcase" />
              </span>
              <span className="link-label">Browse Jobs</span>
            </NavLink>
            <NavLink to="/student/applications" className="sidebar-link">
              <span className="link-icon">
                <Icon name="note" />
              </span>
              <span className="link-label">My Applications</span>
            </NavLink>
          </>
        ) : (
          <>
            <NavLink to="/recruiter/dashboard" className="sidebar-link">
              <span className="link-icon">
                <Icon name="dashboard" />
              </span>
              <span className="link-label">Dashboard</span>
            </NavLink>
            <NavLink to="/recruiter/company-profile" className="sidebar-link">
              <span className="link-icon">
                <Icon name="building" />
              </span>
              <span className="link-label">Company Profile</span>
            </NavLink>
            <NavLink to="/recruiter/post-job" className="sidebar-link">
              <span className="link-icon">
                <Icon name="plus" />
              </span>
              <span className="link-label">Post a Job</span>
            </NavLink>
            <NavLink to="/recruiter/manage-jobs" className="sidebar-link">
              <span className="link-icon">
                <Icon name="clipboard" />
              </span>
              <span className="link-label">Manage Jobs</span>
            </NavLink>
          </>
        )}
      </nav>

      <div className="sidebar-footer">
        <button className="sidebar-link theme-toggle-btn" onClick={toggleTheme}>
          <span className="link-icon">
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </span>
          <span className="link-label">{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
        </button>
        <button className="sidebar-link logout-btn" onClick={logout}>
          <span className="link-icon">
            <Icon name="logout" />
          </span>
          <span className="link-label">Log Out</span>
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
