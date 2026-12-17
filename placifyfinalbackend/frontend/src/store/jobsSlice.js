import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { sameCompany } from '../utils/recruiter';
import {
  fetchJobs,
  createJob,
  setJobStatus,
  applyForJob,
  fetchMyApplications,
  fetchReceivedApplications,
  changeApplicationStatus,
  autoShortlistJob
} from '../services/api';
import { toFrontendJob } from '../utils/jobs';
import { formatDate } from '../utils/dates';

// ---------- Jobs from the backend (async thunks) ----------
// A thunk is an async action: it runs the API call, then Redux calls the matching
// "pending / fulfilled / rejected" case in extraReducers below.

// Load every job. JobsGate (and the Home page) dispatch this once.
export const fetchJobsData = createAsyncThunk('jobs/fetchJobsData', async () => {
  const jobs = await fetchJobs();
  return jobs.map(toFrontendJob);
});

// Called from PostJob.jsx. The server fills in id, company and status.
export const postJob = createAsyncThunk('jobs/postJob', async (jobData) => {
  const job = await createJob({
    title: jobData.title,
    type: jobData.type,
    location: jobData.location,
    stipend: jobData.stipend,
    openings: jobData.openings,
    deadline: jobData.deadline, // 'YYYY-MM-DD' straight from the date input
    description: jobData.description,
    skills: jobData.skills
  });
  return toFrontendJob(job);
});

// Called from ManageJobs.jsx to open/close a posting. Sends the NEW status the server should save.
export const toggleJobStatus = createAsyncThunk(
  'jobs/toggleJobStatus',
  async (jobId, { getState }) => {
    const job = getState().jobs.jobs.find((j) => j.id === jobId);
    const updated = await setJobStatus(jobId, job.status === 'Active' ? 'Closed' : 'Active');
    return toFrontendJob(updated);
  }
);

// ---------- Applications from the backend ----------
// A student gets THEIR applications; a recruiter gets the applications to THEIR company's jobs.
// `user` is the logged-in user from AuthContext. The result is given the same shape the pages
// always used (studentEmail, "Oct 12, 2026" dates), so the pages did not have to change.
export const fetchApplications = createAsyncThunk('jobs/fetchApplications', async (user) => {
  let list;
  if (user.role === 'student') {
    const mine = await fetchMyApplications();
    list = mine.map((a) => ({ ...a, studentName: user.name, studentEmail: user.email }));
  } else {
    list = await fetchReceivedApplications();
  }
  return {
    userId: user.id,
    list: list.map((a) => ({ ...a, appliedDate: formatDate(a.appliedDate) }))
  };
});

// Called from BrowseJobs.jsx and JobDetails.jsx. The stored procedure on the server does the
// checks (closed job, deadline, already applied) and its message becomes the error text.
export const applyToJob = createAsyncThunk(
  'jobs/applyToJob',
  async ({ jobId, user }, { dispatch }) => {
    await applyForJob(jobId);
    await dispatch(fetchApplications(user)); // reload so the new application shows up
  }
);

// Called from ManageJobs.jsx — Shortlist/Reject buttons.
export const updateApplicationStatus = createAsyncThunk(
  'jobs/updateApplicationStatus',
  async ({ applicationId, newStatus }) => {
    return await changeApplicationStatus(applicationId, newStatus); // { id, status, message }
  }
);

// Called from ManageJobs.jsx — "Auto-shortlist" runs a stored procedure (cursor + transaction).
export const autoShortlist = createAsyncThunk(
  'jobs/autoShortlist',
  async ({ jobId, minMatch, minCgpa, user }, { dispatch }) => {
    const { shortlisted } = await autoShortlistJob(jobId, minMatch, minCgpa);
    await dispatch(fetchApplications(user));
    return shortlisted;
  }
);

// A slice = state + the reducers that change it, in one file.
const jobsSlice = createSlice({
  name: 'jobs',
  initialState: {
    jobs: [], // filled from the database by fetchJobsData
    applications: [], // filled from the database by fetchApplications
    applicationsFor: null, // id of the user these applications belong to
    status: 'idle', // 'idle' | 'loading' | 'ready' | 'failed' (for loading jobs)
    error: '',
    applicationsStatus: 'idle', // same idea, for loading applications
    applicationsError: ''
  },
  reducers: {
    // Called from CompanyProfile.jsx when the company name changes, so the recruiter keeps
    // seeing their existing jobs (jobs belong to a recruiter by company name for now).
    renameCompany(state, action) {
      const { from, to } = action.payload;
      state.jobs.forEach((job) => {
        if (sameCompany(job.company, from)) job.company = to;
      });
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchJobsData.pending, (state) => {
        state.status = 'loading';
        state.error = '';
      })
      .addCase(fetchJobsData.fulfilled, (state, action) => {
        state.status = 'ready';
        state.jobs = action.payload;
      })
      .addCase(fetchJobsData.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.error.message;
      })
      // a newly posted job goes to the top of the list
      .addCase(postJob.fulfilled, (state, action) => {
        state.jobs.unshift(action.payload);
      })
      // replace the job with the version the server just saved
      .addCase(toggleJobStatus.fulfilled, (state, action) => {
        const index = state.jobs.findIndex((j) => j.id === action.payload.id);
        if (index !== -1) state.jobs[index] = action.payload;
      })
      .addCase(fetchApplications.pending, (state) => {
        state.applicationsStatus = 'loading';
        state.applicationsError = '';
      })
      .addCase(fetchApplications.fulfilled, (state, action) => {
        state.applicationsStatus = 'ready';
        state.applications = action.payload.list;
        state.applicationsFor = action.payload.userId;
      })
      .addCase(fetchApplications.rejected, (state, action) => {
        state.applicationsStatus = 'failed';
        state.applicationsError = action.error.message;
      })
      // change one application's status in place
      .addCase(updateApplicationStatus.fulfilled, (state, action) => {
        const application = state.applications.find((a) => a.id === action.payload.id);
        if (application) application.status = action.payload.status;
      });
  }
});

export const { renameCompany } = jobsSlice.actions;

// Selector: used by BrowseJobs to disable "Apply" on jobs already applied to.
export const hasApplied = (applications, jobId, studentEmail) =>
  applications.some((a) => a.jobId === jobId && a.studentEmail === studentEmail);

export default jobsSlice.reducer;
