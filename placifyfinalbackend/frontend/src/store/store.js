import { configureStore } from '@reduxjs/toolkit';
import jobsReducer from './jobsSlice';

// The store is the single object holding all Redux state.
// state.jobs is managed by jobsSlice -> { jobs: [...], applications: [...] }
// Both lists now come from the backend database, so nothing is saved in localStorage here.
export const store = configureStore({
  reducer: {
    jobs: jobsReducer
  }
});
