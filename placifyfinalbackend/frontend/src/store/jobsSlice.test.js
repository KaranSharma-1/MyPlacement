// Tests for the Redux slice: the state after each async action (pending / success / failure).
// The api module is replaced with fakes, so no backend is needed.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';

vi.mock('../services/api', () => ({
  fetchJobs: vi.fn(),
  createJob: vi.fn(),
  setJobStatus: vi.fn(),
  applyForJob: vi.fn(),
  fetchMyApplications: vi.fn(),
  fetchReceivedApplications: vi.fn(),
  changeApplicationStatus: vi.fn(),
  autoShortlistJob: vi.fn()
}));

import * as api from '../services/api';
import reducer, {
  fetchJobsData,
  postJob,
  toggleJobStatus,
  fetchApplications,
  applyToJob,
  updateApplicationStatus,
  hasApplied
} from './jobsSlice';

const makeStore = () => configureStore({ reducer: { jobs: reducer } });
const apiJob = {
  id: 1,
  title: 'Dev',
  company: 'TechCorp',
  stipend: 50000,
  deadline: '2026-11-20',
  status: 'Active'
};
const student = { id: 1, email: 'aisha@example.com', name: 'Aisha Khan', role: 'student' };

describe('jobsSlice', () => {
  beforeEach(() => vi.clearAllMocks());

  it('starts empty and idle', () => {
    const { jobs } = makeStore().getState();
    expect(jobs).toMatchObject({
      jobs: [],
      applications: [],
      status: 'idle',
      applicationsFor: null
    });
  });

  it('fetchJobsData: loads jobs and formats stipend/deadline', async () => {
    api.fetchJobs.mockResolvedValue([apiJob]);
    const store = makeStore();
    const promise = store.dispatch(fetchJobsData());
    expect(store.getState().jobs.status).toBe('loading'); // while waiting
    await promise;

    const { jobs, status } = store.getState().jobs;
    expect(status).toBe('ready');
    expect(jobs[0]).toMatchObject({
      title: 'Dev',
      stipend: '₹50,000/mo',
      deadline: 'Nov 20, 2026'
    });
  });

  it('fetchJobsData: remembers the error message when the request fails', async () => {
    api.fetchJobs.mockRejectedValue(new Error('Cannot reach the server'));
    const store = makeStore();
    await store.dispatch(fetchJobsData());
    expect(store.getState().jobs).toMatchObject({
      status: 'failed',
      error: 'Cannot reach the server'
    });
  });

  it('postJob: puts the new job at the top of the list', async () => {
    api.fetchJobs.mockResolvedValue([apiJob]);
    api.createJob.mockResolvedValue({ ...apiJob, id: 2, title: 'New Job' });
    const store = makeStore();
    await store.dispatch(fetchJobsData());
    await store.dispatch(postJob({ title: 'New Job' }));
    expect(store.getState().jobs.jobs.map((j) => j.title)).toEqual(['New Job', 'Dev']);
  });

  it('toggleJobStatus: asks the server for the opposite status and stores the reply', async () => {
    api.fetchJobs.mockResolvedValue([apiJob]);
    api.setJobStatus.mockResolvedValue({ ...apiJob, status: 'Closed' });
    const store = makeStore();
    await store.dispatch(fetchJobsData());
    await store.dispatch(toggleJobStatus(1));

    expect(api.setJobStatus).toHaveBeenCalledWith(1, 'Closed'); // job was Active, so ask for Closed
    expect(store.getState().jobs.jobs[0].status).toBe('Closed');
  });

  it('fetchApplications (student): adds the student email and formats the date', async () => {
    api.fetchMyApplications.mockResolvedValue([
      { id: 5, jobId: 1, status: 'Applied', appliedDate: '2026-11-10' }
    ]);
    const store = makeStore();
    await store.dispatch(fetchApplications(student));

    const { applications, applicationsFor } = store.getState().jobs;
    expect(applicationsFor).toBe(1);
    expect(applications[0]).toMatchObject({
      id: 5,
      studentEmail: 'aisha@example.com',
      appliedDate: 'Nov 10, 2026'
    });
    expect(hasApplied(applications, 1, 'aisha@example.com')).toBe(true);
    expect(hasApplied(applications, 2, 'aisha@example.com')).toBe(false); // never applied to job 2
    expect(hasApplied(applications, 1, 'rohan@example.com')).toBe(false); // someone else's application doesn't count
  });

  it('applyToJob: sends the application, then reloads the list', async () => {
    api.applyForJob.mockResolvedValue({ message: 'Application submitted' });
    api.fetchMyApplications.mockResolvedValue([
      { id: 6, jobId: 1, status: 'Applied', appliedDate: '2026-11-10' }
    ]);
    const store = makeStore();
    await store.dispatch(applyToJob({ jobId: 1, user: student }));

    expect(api.applyForJob).toHaveBeenCalledWith(1);
    expect(store.getState().jobs.applications).toHaveLength(1);
  });

  it('applyToJob: a refused application rejects with the server message', async () => {
    api.applyForJob.mockRejectedValue(new Error('You have already applied to this job'));
    const store = makeStore();
    const result = await store.dispatch(applyToJob({ jobId: 1, user: student }));
    expect(result.error.message).toBe('You have already applied to this job');
  });

  it('updateApplicationStatus: changes just that application', async () => {
    api.fetchReceivedApplications.mockResolvedValue([
      { id: 1, jobId: 1, status: 'Applied', appliedDate: '2026-11-10' },
      { id: 2, jobId: 1, status: 'Applied', appliedDate: '2026-11-10' }
    ]);
    api.changeApplicationStatus.mockResolvedValue({ id: 2, status: 'Shortlisted' });
    const store = makeStore();
    await store.dispatch(
      fetchApplications({ id: 9, role: 'recruiter', email: 'r@x.com', name: 'R' })
    );
    await store.dispatch(updateApplicationStatus({ applicationId: 2, newStatus: 'Shortlisted' }));

    expect(store.getState().jobs.applications.map((a) => a.status)).toEqual([
      'Applied',
      'Shortlisted'
    ]);
  });
});
