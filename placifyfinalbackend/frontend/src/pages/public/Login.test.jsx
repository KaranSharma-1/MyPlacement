// Tests the login form: validation messages, a successful login, and server errors.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Routes, Route } from 'react-router-dom';

vi.mock('../../services/api', () => ({
  loginUser: vi.fn(),
  fetchStudentProfile: vi
    .fn()
    .mockResolvedValue({ fullName: 'Aisha Khan', email: 'aisha@example.com', skills: [] }),
  fetchCompanyProfile: vi.fn().mockResolvedValue({ companyName: 'TechCorp' })
}));

import { loginUser } from '../../services/api';
import { AuthContext } from '../../context/AuthContext';
import Login from './Login';
import { renderWithProviders } from '../../test/renderWithProviders';
import { studentUser } from '../../test/fixtures';

// Login needs `login` from AuthContext , so we pass our own fake and check it was called.
function setup() {
  const login = vi.fn();
  renderWithProviders(
    <AuthContext.Provider value={{ user: null, login }}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/student/dashboard" element={<p>Student dashboard page</p>} />
      </Routes>
    </AuthContext.Provider>,
    { route: '/login' }
  );
  return { login };
}

const fillAndSubmit = async (email, password, role) => {
  await userEvent.type(screen.getByLabelText('Email address'), email);
  await userEvent.type(screen.getByLabelText('Password'), password);
  await userEvent.click(screen.getByRole('button', { name: role }));
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
};

describe('Login page', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows validation errors and does not call the server when the form is empty', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(screen.getByText(/email is required/i)).toBeInTheDocument();
    expect(loginUser).not.toHaveBeenCalled();
  });

  it('logs in, saves the user and moves to the dashboard', async () => {
    loginUser.mockResolvedValue({ token: 'abc', user: studentUser });
    const { login } = setup();
    await fillAndSubmit('aisha@example.com', 'Placify@123', 'Student');

    await waitFor(() => expect(screen.getByText('Student dashboard page')).toBeInTheDocument());
    expect(loginUser).toHaveBeenCalledWith('aisha@example.com', 'Placify@123');
    expect(login).toHaveBeenCalledWith(studentUser, 'abc');
  });

  it('shows the server message when the password is wrong', async () => {
    loginUser.mockRejectedValue(new Error('Invalid email or password'));
    const { login } = setup();
    await fillAndSubmit('aisha@example.com', 'wrongpass', 'Student');

    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('refuses to log in when the chosen role does not match the account', async () => {
    loginUser.mockResolvedValue({ token: 'abc', user: studentUser }); // a student account...
    const { login } = setup();
    await fillAndSubmit('aisha@example.com', 'Placify@123', 'Recruiter'); // ...but "Recruiter" is selected

    expect(await screen.findByText(/This is a student account/)).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });
});
