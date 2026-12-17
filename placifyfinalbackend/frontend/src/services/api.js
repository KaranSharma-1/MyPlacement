// API layer: every call to the Node/Express backend lives here, built on request() below.
// The pages never use fetch directly, so the backend address and token handling are in ONE place.

// Backend address comes from the environment file (frontend/.env), so it can differ
// between your laptop and the deployed site without touching the code.
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

// One function every real call goes through: adds the login token, sends/reads JSON,
// and turns any failure into an Error whose message is safe to show on screen.
async function request(path, { method = 'GET', body } = {}) {
  // Safety net for deployment: a site running on the internet can never reach a backend on
  // "localhost" (that would be the visitor's own computer). If that happens the site was built
  // without VITE_API_URL, so say so clearly instead of showing a mysterious network error.
  const siteIsLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);
  if (!siteIsLocal && API_URL.includes('localhost')) {
    throw new Error(
      'This site was built without the backend address. Set VITE_API_URL and build again.'
    );
  }

  const token = localStorage.getItem('token');
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: body ? JSON.stringify(body) : undefined
    });
  } catch {
    // fetch only throws when the server cannot be reached at all
    throw new Error('Cannot reach the server. Please check that the backend is running.');
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || 'Something went wrong. Please try again.');
    error.status = response.status; // e.g. 401 = not logged in / token expired
    throw error;
  }
  return data;
}

// ---------- Auth (real) ----------
export const loginUser = (email, password) =>
  request('/auth/login', { method: 'POST', body: { email, password } });
export const registerUser = (details) =>
  request('/auth/register', { method: 'POST', body: details });
export const fetchCurrentUser = () => request('/auth/me');

// ---------- Jobs (real) ----------
export const fetchJobs = () => request('/jobs');
export const createJob = (job) => request('/jobs', { method: 'POST', body: job });
export const setJobStatus = (id, status) =>
  request(`/jobs/${id}/status`, { method: 'PATCH', body: { status } });

// ---------- Applications (real) ----------
export const applyForJob = (jobId) => request('/applications', { method: 'POST', body: { jobId } });
export const fetchMyApplications = () => request('/applications/mine');
export const fetchReceivedApplications = () => request('/applications/received');
export const changeApplicationStatus = (id, status) =>
  request(`/applications/${id}/status`, { method: 'PATCH', body: { status } });
export const autoShortlistJob = (jobId, minMatch, minCgpa) =>
  request(`/applications/job/${jobId}/shortlist`, { method: 'POST', body: { minMatch, minCgpa } });

// ---------- Public numbers for the home page (real) ----------
export const fetchStats = () => request('/stats');

// ---------- Profiles (real) - read here, saving is added in a later part ----------
export const fetchStudentProfile = () => request('/profile/student');
export const fetchCompanyProfile = () => request('/profile/company');
export const saveStudentProfile = (profile) =>
  request('/profile/student', { method: 'PUT', body: profile });
export const saveCompanyProfile = (company) =>
  request('/profile/company', { method: 'PUT', body: company });
