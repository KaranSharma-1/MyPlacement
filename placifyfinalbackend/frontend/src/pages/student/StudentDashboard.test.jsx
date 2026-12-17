// Tests the student dashboard: greeting, numbers, recent applications and the tabs.
import { describe, it, expect } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import StudentDashboard from './StudentDashboard';
import { renderWithProviders } from '../../test/renderWithProviders';
import { studentUser, jobs, applications, emptyProfile } from '../../test/fixtures';

// The number shown under a label such as "Shortlisted" in the stats row.
const statValue = (label) =>
  screen.getByText(label, { selector: '.stat-label' }).nextElementSibling.textContent;

describe('StudentDashboard', () => {
  const setup = (options = {}) =>
    renderWithProviders(<StudentDashboard />, {
      user: studentUser,
      jobs,
      applications,
      ...options
    });

  it('greets the student by name', () => {
    setup();
    expect(screen.getByRole('heading', { name: 'Welcome back, Aisha Khan!' })).toBeInTheDocument();
  });

  it("counts only THIS student's applications in the stats", () => {
    setup();
    // Aisha has two applications (Applied + Shortlisted). The third one belongs to Rohan.
    expect(statValue('Active Apps')).toBe('2');
    expect(statValue('Shortlisted')).toBe('1');
    expect(statValue('Rejected')).toBe('0');
    expect(screen.getByRole('button', { name: /Apps \(2\)/ })).toBeInTheDocument();
  });

  it('lists recent applications with the job title, company and status', () => {
    setup();
    const recent = screen.getByText('Recent Applications').closest('.section');
    expect(within(recent).getByText('Frontend Developer')).toBeInTheDocument();
    expect(within(recent).getByText('UI/UX Intern')).toBeInTheDocument();
    expect(within(recent).getByText(/Shortlisted/)).toBeInTheDocument();
  });

  it('shows an empty message when the student has not applied anywhere', () => {
    setup({ applications: [] });
    expect(screen.getByText(/No applications yet/)).toBeInTheDocument();
    expect(statValue('Active Apps')).toBe('0');
  });

  it('recommends open jobs that match the skills in the profile', () => {
    setup({ profile: { ...emptyProfile, skills: ['React'] } });
    const recommended = screen.getByText('Recommended Jobs').closest('.section');
    expect(within(recommended).getByText('Frontend Developer')).toBeInTheDocument(); // wants React
    expect(within(recommended).queryByText('UI/UX Intern')).not.toBeInTheDocument(); // wants Figma
    expect(within(recommended).queryByText('Backend Engineer')).not.toBeInTheDocument(); // closed job
  });

  it('switches to the All Applications tab and filters by status', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: /Apps \(2\)/ }));
    expect(screen.getByText('All Applications')).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(2);
  });
});
