import { useContext, useEffect, useState } from 'react';
import Navbar from '../../components/Navbar';
import { Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { fetchStats } from '../../services/api';
import { fetchJobsData } from '../../store/jobsSlice';
import { isJobOpen } from '../../utils/dates';
import { AuthContext } from '../../context/AuthContext';
import { plural } from '../../utils/text';
import './Home.css';
import Icon from '../../components/Icon';

function Home() {
  const { user } = useContext(AuthContext);
  const dashboardPath = user?.role === 'recruiter' ? '/recruiter/dashboard' : '/student/dashboard';

  // Real numbers from the database (public endpoint, so they work before anyone logs in).
  // If the backend is down the numbers simply show 0 instead of br eaking the home page.
  const [numbers, setNumbers] = useState({
    openJobs: 0,
    companiesHiring: 0,
    applications: 0,
    shortlisted: 0
  });
  useEffect(() => {
    fetchStats()
      .then(setNumbers)
      .catch(() => {});
  }, []);
  const { companiesHiring, applications, shortlisted } = numbers;

  // The job cards on this page come from the jobs list (public too). Load it if nobody has yet.
  const { jobs, status } = useSelector((state) => state.jobs);
  const dispatch = useDispatch();
  useEffect(() => {
    if (status === 'idle') dispatch(fetchJobsData());
  }, [status, dispatch]);
  const openJobs = jobs.filter(isJobOpen);

  const stats = [
    {
      value: numbers.openJobs,
      label: numbers.openJobs === 1 ? 'Open Job' : 'Open Jobs',
      icon: 'briefcase'
    },
    {
      value: companiesHiring,
      label: companiesHiring === 1 ? 'Company Hiring' : 'Companies Hiring',
      icon: 'building'
    },
    {
      value: applications,
      label: applications === 1 ? 'Application Sent' : 'Applications Sent',
      icon: 'note'
    },
    {
      value: shortlisted,
      label: shortlisted === 1 ? 'Student Shortlisted' : 'Students Shortlisted',
      icon: 'star'
    }
  ];

  return (
    <div className="home">
      <Navbar />

      {/* Hero Section */}
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-content">
            <div className="hero-badge">
              <Icon name="rocket" /> Next-Gen Placement Platform
            </div>
            <h1 className="hero-title">
              Placement season, <br />
              <span className="gradient-text">without the spreadsheets</span>
            </h1>
            <p className="hero-description">
              Placify replaces shared spreadsheets and WhatsApp forwards with one place where
              students and recruiters connect — profiles, postings, and applications, all tracked
              automatically.
            </p>
            <div className="hero-buttons">
              {user ? (
                <Link to={dashboardPath} className="btn-primary">
                  Go to Dashboard →
                </Link>
              ) : (
                <>
                  <Link to="/register" className="btn-primary">
                    Get Started →
                  </Link>
                  <Link to="/login" className="btn-secondary">
                    Log In
                  </Link>
                </>
              )}
            </div>
            <div className="hero-trust">
              <span>
                <Icon name="dot-green" /> {plural(openJobs.length, 'job')} open right now
              </span>
              <span>•</span>
              <span>
                {companiesHiring} {companiesHiring === 1 ? 'company' : 'companies'} hiring
              </span>
            </div>
          </div>

          <div className="hero-visual">
            {/* The first three open jobs from the store — real postings, not sample text */}
            {openJobs.slice(0, 3).map((job, index) => (
              <div className={`floating-card card-${index + 1}`} key={job.id}>
                <div className="card-badge">
                  <Icon name="dot-green" /> Open
                </div>
                <div className="card-icon">
                  <Icon name={job.logo} />
                </div>
                <h4>{job.title}</h4>
                <p>{job.company}</p>
                <div className="card-tags">
                  <span>{job.type}</span>
                  <span>{job.location}</span>
                </div>
              </div>
            ))}
            <div className="hero-glow"></div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="stats-section">
        <div className="container">
          <div className="stats-grid">
            {stats.map((stat) => (
              <div className="home-stat-item" key={stat.label}>
                <div className="home-stat-icon">
                  <Icon name={stat.icon} />
                </div>
                <div className="home-stat-value">{stat.value}</div>
                <div className="home-stat-label">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="how-section">
        <div className="container">
          <div className="section-header">
            <span className="section-tag">Simple Process</span>
            <h2 className="home-section-title">How it works</h2>
            <p className="section-subtitle">Get started in three easy steps</p>
          </div>

          <div className="steps-grid">
            <div className="step-card">
              <div className="step-number">01</div>
              <div className="step-icon">
                <Icon name="note" />
              </div>
              <h3>Sign up</h3>
              <p>Choose your role — student or recruiter — and create your account in seconds.</p>
            </div>
            <div className="step-card">
              <div className="step-number">02</div>
              <div className="step-icon">
                <Icon name="clipboard" />
              </div>
              <h3>Build profile</h3>
              <p>
                Add your details once. Students: branch, CGPA, skills. Recruiters: company, roles.
              </p>
            </div>
            <div className="step-card">
              <div className="step-number">03</div>
              <div className="step-icon">
                <Icon name="rocket" />
              </div>
              <h3>Start matching</h3>
              <p>Apply to jobs, review candidates, and track everything in real-time.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Roles Section */}
      <section className="roles-section">
        <div className="container">
          <div className="section-header">
            <span className="section-tag">For Everyone</span>
            <h2 className="home-section-title">Built for students & recruiters</h2>
          </div>

          <div className="roles-grid">
            <div className="role-card student-role">
              <div className="home-role-icon">
                <Icon name="graduation" />
              </div>
              <h3>For Students</h3>
              <ul className="role-features">
                <li>
                  <Icon name="check" /> Build profile once — branch, CGPA, skills
                </li>
                <li>
                  <Icon name="check" /> Browse openings without digging through email
                </li>
                <li>
                  <Icon name="check" /> See exactly where each application stands
                </li>
              </ul>
              {user ? (
                <Link to={dashboardPath} className="home-role-btn">
                  Go to Dashboard →
                </Link>
              ) : (
                <Link to="/register" className="home-role-btn">
                  Join as Student →
                </Link>
              )}
            </div>

            <div className="role-card recruiter-role">
              <div className="home-role-icon">
                <Icon name="building" />
              </div>
              <h3>For Recruiters</h3>
              <ul className="role-features">
                <li>
                  <Icon name="check" /> Set up company profile in minutes
                </li>
                <li>
                  <Icon name="check" /> Post openings and reach the whole batch
                </li>
                <li>
                  <Icon name="check" /> Review applicants without shared spreadsheets
                </li>
              </ul>
              {user ? (
                <Link to={dashboardPath} className="home-role-btn">
                  Go to Dashboard →
                </Link>
              ) : (
                <Link to="/register" className="home-role-btn">
                  Join as Recruiter →
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <div className="container">
          <div className="cta-box">
            <h2>Ready to simplify placements?</h2>
            <p>Bring students and recruiters together in one place</p>
            {user ? (
              <Link to={dashboardPath} className="cta-btn">
                Go to Dashboard →
              </Link>
            ) : (
              <Link to="/register" className="cta-btn">
                Get Started Free →
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-brand">
              <div className="footer-logo">
                Placify<span>.</span>
              </div>
              <p>Making placements simple for everyone.</p>
            </div>
            <div className="footer-links">
              {user ? (
                <Link to={dashboardPath}>Dashboard</Link>
              ) : (
                <>
                  <Link to="/login">Log In</Link>
                  <Link to="/register">Register</Link>
                </>
              )}
            </div>
          </div>
          <div className="footer-bottom">
            <span>&copy; 2026 Placify. All rights reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Home;
