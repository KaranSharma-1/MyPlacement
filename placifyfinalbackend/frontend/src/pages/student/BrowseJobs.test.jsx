// Tests Browse Jobs: only open jobs are listed, search/filter work,  Apply sends the application.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../../services/api', () => ({
  applyForJob: vi.fn(),
  fetchMyApplications: vi.fn().mockResolvedValue([])
}));

import { applyForJob, fetchMyApplications } from '../../services/api';
import BrowseJobs from './BrowseJobs';
import { renderWithProviders } from '../../test/renderWithProviders';
import { studentUser, jobs } from '../../test/fixtures';

const setup = (options = {}) =>
  renderWithProviders(<BrowseJobs />, { user: studentUser, jobs, ...options });

describe('BrowseJobs', () => {
  beforeEach(() => vi.clearAllMocks());

  it('lists only jobs that are open (the closed job is hidden)', () => {
    setup();
    expect(screen.getByRole('heading', { name: 'Frontend Developer' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'UI/UX Intern' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Backend Engineer' })).not.toBeInTheDocument();
  });

  it('filters the list while typing in the search box', async () => {
    setup();
    await userEvent.type(screen.getByPlaceholderText(/Search jobs/), 'design'); // matches the company DesignHub
    expect(screen.getByRole('heading', { name: 'UI/UX Intern' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Frontend Developer' })).not.toBeInTheDocument();
  });

  it('filters by job type', async () => {
    setup();
    await userEvent.selectOptions(screen.getByRole('combobox'), 'Internship');
    expect(screen.getByRole('heading', { name: 'UI/UX Intern' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Frontend Developer' })).not.toBeInTheDocument();
  });

  it('shows "No jobs found" when nothing matches', async () => {
    setup();
    await userEvent.type(screen.getByPlaceholderText(/Search jobs/), 'zzzz');
    expect(screen.getByText('No jobs found')).toBeInTheDocument();
  });

  it('applies to a job: calls the server and shows a success message', async () => {
    applyForJob.mockResolvedValue({ message: 'Application submitted' });
    fetchMyApplications.mockResolvedValue([
      { id: 1, jobId: 1, status: 'Applied', appliedDate: '2026-11-10' }
    ]);
    setup();

    await userEvent.click(screen.getAllByRole('button', { name: /Apply Now/ })[0]);

    expect(applyForJob).toHaveBeenCalledWith(1);
    expect(
      await screen.findByText(/Application submitted for Frontend Developer at TechCorp/)
    ).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /Applied/ })).toBeDisabled();
  });

  it("shows the server's message when the application is refused", async () => {
    applyForJob.mockRejectedValue(new Error('You have already applied to this job'));
    setup();

    await userEvent.click(screen.getAllByRole('button', { name: /Apply Now/ })[0]);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You have already applied to this job'
    );
  });
});
