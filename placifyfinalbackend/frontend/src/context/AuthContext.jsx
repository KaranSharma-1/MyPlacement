import { createContext, useState, useEffect } from 'react';
import { loadJSON } from '../utils/storage';
import { fetchCurrentUser } from '../services/api';

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  // localStorage.getItem is synchronous, so there's no real "loading" period —
  // read it straight into the initial state (same pattern as ThemeContext),
  // instead of an effect that sets state a moment after the first render.
  const [user, setUser] = useState(() => {
    const savedUser = loadJSON('user', null);
    // Only trust a saved user that looks complete AND has a login token; anything else counts as logged out.
    const isValid =
      savedUser &&
      savedUser.email &&
      ['student', 'recruiter'].includes(savedUser.role) &&
      localStorage.getItem('token');
    return isValid ? savedUser : null;
  });

  // The server gave us a token + user when they logged in or registered: keep both.
  // The token is sent with every API call; the user is what the pages display.
  const login = (userData, token) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('token', token);
  };

  // Changes part of the logged-in user (e.g. the name after saving the profile) and remembers it.
  const updateUser = (changes) => {
    const next = { ...user, ...changes };
    setUser(next);
    localStorage.setItem('user', JSON.stringify(next));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  };

  // When the app opens with a saved login, ask the server if the token is still good.
  // If it expired (or the account was deleted) the server answers 401 and we log out.
  // Any other error (e.g. server offline) is ignored so the saved login keeps working.
  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    fetchCurrentUser()
      .then((data) => {
        setUser(data.user);
        localStorage.setItem('user', JSON.stringify(data.user));
      })
      .catch((error) => {
        if (error.status === 401) {
          setUser(null);
          localStorage.removeItem('user');
          localStorage.removeItem('token');
        }
      });
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}
