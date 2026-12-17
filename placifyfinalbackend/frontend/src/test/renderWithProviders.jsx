// Helper: renders a page with everything it normally gets from the app —
// the Redux store, the Auth/Profile/Company contexts and a router.
// Each test passes in only the data it cares about.
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import jobsReducer from '../store/jobsSlice';
import { AuthContext } from '../context/AuthContext';
import { StudentProfileContext } from '../context/StudentProfileContext';
import { CompanyContext } from '../context/CompanyContext';
import { ThemeContext } from '../context/ThemeContext';
import { emptyProfile } from './fixtures';

export function renderWithProviders(
  ui,
  {
    user = null,
    jobs = [],
    applications = [],
    profile = emptyProfile,
    company = { companyName: '' },
    route = '/',
    jobsState = {}
  } = {}
) {
  // A brand-new store for each test, started with the jobs/applications the test gives it.
  const store = configureStore({
    reducer: { jobs: jobsReducer },
    preloadedState: {
      jobs: {
        jobs,
        applications,
        applicationsFor: user ? user.id : null,
        status: 'ready',
        error: '',
        applicationsStatus: 'ready',
        applicationsError: '',
        ...jobsState
      }
    }
  });
  const login = () => {};
  const logout = () => {};
  const updateUser = () => {};

  const result = render(
    <Provider store={store}>
      <AuthContext.Provider value={{ user, login, logout, updateUser }}>
        <ThemeContext.Provider value={{ theme: 'light', toggleTheme: () => {} }}>
          <StudentProfileContext.Provider value={{ profile, updateProfile: () => {} }}>
            <CompanyContext.Provider value={{ company, updateCompany: () => {} }}>
              <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
            </CompanyContext.Provider>
          </StudentProfileContext.Provider>
        </ThemeContext.Provider>
      </AuthContext.Provider>
    </Provider>
  );
  return { store, ...result };
}
