import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { CompanyProvider } from './context/CompanyContext';
import { Provider } from 'react-redux';
import { store } from './store/store';
import { StudentProfileProvider } from './context/StudentProfileContext';

// Layouts
import DashboardLayout from './layouts/DashboardLayout';

// Components
import ProtectedRoute from './components/ProtectedRoute';
import JobsGate from './components/JobsGate';
import Loader from './components/Loader';

const Home = lazy(() => import('./pages/public/Home'));
const Login = lazy(() => import('./pages/public/Login'));
const Register = lazy(() => import('./pages/public/Register'));
const NotFound = lazy(() => import('./pages/public/NotFound'));

// Student pages
const StudentDashboard = lazy(() => import('./pages/student/StudentDashboard'));
const Profile = lazy(() => import('./pages/student/Profile'));
const BrowseJobs = lazy(() => import('./pages/student/BrowseJobs'));
const JobDetails = lazy(() => import('./pages/student/JobDetails'));
const MyApplications = lazy(() => import('./pages/student/MyApplications'));

// Recruiter pages
const RecruiterDashboard = lazy(() => import('./pages/recruiter/RecruiterDashboard'));
const CompanyProfile = lazy(() => import('./pages/recruiter/CompanyProfile'));
const PostJob = lazy(() => import('./pages/recruiter/PostJob'));
const ManageJobs = lazy(() => import('./pages/recruiter/ManageJobs'));

import './App.css';

function App() {
  return (
    <Provider store={store}>
      <AuthProvider>
        <CompanyProvider>
          <StudentProfileProvider>
            <ThemeProvider>
              <BrowserRouter>
                <div className="App">
                  <Suspense
                    fallback={
                      <div className="page-loading">
                        <Loader text="Loading page..." />
                      </div>
                    }
                  >
                    <Routes>
                      {/* Public routes — no authentication required */}
                      <Route path="/" element={<Home />} />
                      <Route path="/login" element={<Login />} />
                      <Route path="/register" element={<Register />} />
                      {/* Protected routes with DashboardLayout (Sidebar) */}
                      <Route element={<DashboardLayout />}>
                        {/* JobsGate loads the jobs from the backend once, then shows the page (see JobsGate.jsx) */}
                        <Route element={<JobsGate />}>
                          {/* Student routes — only accessible by students */}
                          <Route
                            path="/student/dashboard"
                            element={
                              <ProtectedRoute allowedRoles={['student']}>
                                <StudentDashboard />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/student/profile"
                            element={
                              <ProtectedRoute allowedRoles={['student']}>
                                <Profile />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/student/browse-jobs"
                            element={
                              <ProtectedRoute allowedRoles={['student']}>
                                <BrowseJobs />
                              </ProtectedRoute>
                            }
                          />
                          {/* :jobId is a URL parameter — JobDetails reads it with useParams() */}
                          <Route
                            path="/student/browse-jobs/:jobId"
                            element={
                              <ProtectedRoute allowedRoles={['student']}>
                                <JobDetails />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/student/applications"
                            element={
                              <ProtectedRoute allowedRoles={['student']}>
                                <MyApplications />
                              </ProtectedRoute>
                            }
                          />
                          {/* Recruiter routes — only accessible by recruiters */}
                          <Route
                            path="/recruiter/dashboard"
                            element={
                              <ProtectedRoute allowedRoles={['recruiter']}>
                                <RecruiterDashboard />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/recruiter/company-profile"
                            element={
                              <ProtectedRoute allowedRoles={['recruiter']}>
                                <CompanyProfile />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/recruiter/post-job"
                            element={
                              <ProtectedRoute allowedRoles={['recruiter']}>
                                <PostJob />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/recruiter/manage-jobs"
                            element={
                              <ProtectedRoute allowedRoles={['recruiter']}>
                                <ManageJobs />
                              </ProtectedRoute>
                            }
                          />
                        </Route>
                      </Route>
                      {/* Catch-all — any unmatched URL (typo, bad link) gets a real page instead of blank */}
                      <Route path="*" element={<NotFound />} />
                    </Routes>
                  </Suspense>
                </div>
              </BrowserRouter>
            </ThemeProvider>
          </StudentProfileProvider>
        </CompanyProvider>
      </AuthProvider>
    </Provider>
  );
}

export default App;
