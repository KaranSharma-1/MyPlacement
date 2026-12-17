// Tests the recruiter dashboard: a recruiter sees only their own company's jobs and numbers.
import { describe, it, expect } from 'vitest';
import { screen, within } from '@testing-library/react';
import RecruiterDashboard from './RecruiterDashboard';
import { renderWithProviders } from '../../test/renderWithProviders';
import { recruiterUser, jobs, applications } from '../../test/fixtures';

const statValue = (label) =>
  screen.getByText(label, { selector: '.stat-label' }).nextElementSibling.textContent;

describe('RecruiterDashboard', () => {
  const setup = (options = {}) =>
    renderWithProviders(<RecruiterDashboard />, {
      user: recruiterUser,
      jobs,
      applications,
      company: { companyName: 'TechCorp' },
      ...options
    });

  it('greets the recruiter', () => {
    setup();
    expect(
      screen.getByRole('heading', { name: 'Welcome back, Tara Recruiter!' })
    ).toBeInTheDocument();
  });

  it("shows only this company's numbers", () => {
    setup();
    // TechCorp has jobs 1 (Active) and 3 (Closed). Applications 10 and 12 are for job 1; 11 is for DesignHub.
    expect(statValue('Active Jobs')).toBe('1');
    expect(statValue('Total Applicants')).toBe('2');
    expect(statValue('Shortlisted')).toBe('0');
    expect(statValue('Shortlist Rate')).toBe('0%');
  });

  it("lists the company's active openings with applicant counts, not other companies' jobs", () => {
    setup();
    const section = screen.getByText('Active Openings Overview').closest('.section');
    expect(within(section).getByText('Frontend Developer')).toBeInTheDocument();
    expect(within(section).getByText('2 Applicants')).toBeInTheDocument();
    expect(within(section).queryByText('UI/UX Intern')).not.toBeInTheDocument(); // DesignHub's job
  });

  it('shows a hint when the recruiter has no company name yet', () => {
    setup({ company: { companyName: '' } });
    expect(screen.getByText(/Add your company name/)).toBeInTheDocument();
    expect(statValue('Active Jobs')).toBe('0');
  });

  it('shows "—" as the shortlist rate while there are no applicants', () => {
    setup({ applications: [] });
    expect(statValue('Shortlist Rate')).toBe('—');
  });
});
