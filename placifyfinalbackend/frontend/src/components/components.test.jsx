// Tests for shared components: route protection, the loading gate, and the memoized job card.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
// matchJob() is called once every time JobCard's function runs, so counting its calls
// counts how many times the card was (re)rendered. The real function still runs.
vi.mock('../utils/recommend', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, matchJob: vi.fn(actual.matchJob) };
});

import { matchJob } from '../utils/recommend';
import { AuthContext } from '../context/AuthContext';
import ProtectedRoute from './ProtectedRoute';
import JobsGate from './JobsGate';
import JobCard from './JobCard';
import { renderWithProviders } from '../test/renderWithProviders';
import { studentUser, recruiterUser, jobs } from '../test/fixtures';

// Renders `page` at /secret with a given logged-in user and shows where the visitor ended up.
function renderProtected(user, allowedRoles) {
  render(
    <AuthContext.Provider value={{ user }}>
      <MemoryRouter initialEntries={['/secret']}>
        <Routes>
          <Route
            path="/secret"
            element={
              <ProtectedRoute allowedRoles={allowedRoles}>
                <p>Secret page</p>
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<p>Login page</p>} />
          <Route path="/student/dashboard" element={<p>Student dashboard</p>} />
          <Route path="/recruiter/dashboard" element={<p>Recruiter dashboard</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('ProtectedRoute', () => {
  it('sends a visitor who is not logged in to the login page', () => {
    renderProtected(null, ['student']);
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('shows the page to a user with the right role', () => {
    renderProtected(studentUser, ['student']);
    expect(screen.getByText('Secret page')).toBeInTheDocument();
  });

  it('sends a user with the wrong role to their OWN dashboard', () => {
    renderProtected(recruiterUser, ['student']);
    expect(screen.getByText('Recruiter dashboard')).toBeInTheDocument();
  });
});

describe('JobsGate', () => {
  const gate = (options) =>
    renderWithProviders(
      <Routes>
        <Route element={<JobsGate />}>
          <Route path="/" element={<p>The real page</p>} />
        </Route>
      </Routes>,
      options
    );

  it('shows a loader while the jobs are loading', () => {
    gate({ jobsState: { status: 'loading' } });
    expect(screen.getByText('Loading...')).toBeInTheDocument();
    expect(screen.queryByText('The real page')).not.toBeInTheDocument();
  });

  it('shows the error with a Retry button when loading failed', () => {
    gate({ jobsState: { status: 'failed', error: 'Cannot reach the server' } });
    expect(screen.getByRole('alert')).toHaveTextContent('Cannot reach the server');
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });

  it('shows the page once the jobs are ready', () => {
    gate({});
    expect(screen.getByText('The real page')).toBeInTheDocument();
  });
});

describe('JobCard', () => {
  const props = {
    job: jobs[0],
    applied: false,
    applying: false,
    studentSkills: ['React'],
    onApply: vi.fn()
  };
  const renderCard = (overrides = {}) =>
    render(
      <MemoryRouter>
        <JobCard {...props} {...overrides} />
      </MemoryRouter>
    );

  it('shows the job details and the skill match', () => {
    renderCard();
    expect(screen.getByRole('heading', { name: 'Frontend Developer' })).toBeInTheDocument();
    expect(screen.getByText('TechCorp')).toBeInTheDocument();
    expect(screen.getByText(/₹1,20,000\/mo/)).toBeInTheDocument();
    expect(screen.getByText(/50% skill match/)).toBeInTheDocument(); // knows React, job wants React + CSS
  });

  it('calls onApply with the job when Apply is clicked', async () => {
    const onApply = vi.fn();
    renderCard({ onApply });
    await userEvent.click(screen.getByRole('button', { name: /Apply Now/ }));
    expect(onApply).toHaveBeenCalledWith(jobs[0]);
  });

  it('disables the button once the student has applied', () => {
    renderCard({ applied: true });
    expect(screen.getByRole('button', { name: /Applied/ })).toBeDisabled();
  });

  // The "re-rendering" proof: count how many times the card renders.
  describe('re-rendering', () => {
    beforeEach(() => matchJob.mockClear());
    const sameSkills = ['React']; // created once, so the reference never changes
    const sameOnApply = vi.fn();

    it('does NOT re-render when the parent re-renders with the same props (React.memo)', async () => {
      function Parent() {
        const [clicks, setClicks] = useState(0);
        return (
          <>
            <button onClick={() => setClicks(clicks + 1)}>parent clicked {clicks}</button>
            <JobCard
              job={jobs[0]}
              applied={false}
              applying={false}
              studentSkills={sameSkills}
              onApply={sameOnApply}
            />
          </>
        );
      }

      render(
        <MemoryRouter>
          <Parent />
        </MemoryRouter>
      );
      expect(matchJob).toHaveBeenCalledTimes(1); // first render

      await userEvent.click(screen.getByRole('button', { name: /parent clicked/ }));
      expect(screen.getByRole('button', { name: 'parent clicked 1' })).toBeInTheDocument(); // the parent DID re-render
      expect(matchJob).toHaveBeenCalledTimes(1); // ...but the card did not
    });

    it('DOES re-render when one of its props changes', () => {
      const card = (applying) => (
        <MemoryRouter>
          <JobCard
            job={jobs[0]}
            applied={false}
            applying={applying}
            studentSkills={sameSkills}
            onApply={sameOnApply}
          />
        </MemoryRouter>
      );
      const { rerender } = render(card(false));
      rerender(card(true));
      expect(matchJob).toHaveBeenCalledTimes(2);
      expect(screen.getByText('Applying...')).toBeInTheDocument();
    });
  });
});
