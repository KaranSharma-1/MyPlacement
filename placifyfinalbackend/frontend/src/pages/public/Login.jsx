import { useState, useContext, useRef, useEffect } from 'react';
import Navbar from '../../components/Navbar';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { StudentProfileContext } from '../../context/StudentProfileContext';
import { CompanyContext } from '../../context/CompanyContext';
import { loadProfilesAfterLogin } from '../../utils/syncProfiles';
import { loginUser } from '../../services/api';
import InlineMessage from '../../components/InlineMessage';
import { required, minLength, isEmail, validateForm } from '../../utils/validators';
import './Login.css';
import Icon from '../../components/Icon';

// One rule per field: returns an error message, or '' when the value is fine.
const RULES = {
  email: v => required(v, 'Email') || isEmail(v),
  password: v => required(v, 'Password') || minLength(v, 6, 'Password'),
  role: v => (v ? '' : 'Please select a role')
};

function Login() {
  const { login } = useContext(AuthContext);
  const { updateProfile } = useContext(StudentProfileContext);
  const { updateCompany } = useContext(CompanyContext);
  const navigate = useNavigate();
  const location = useLocation();
  // ProtectedRoute/DashboardLayout pass the page the user originally asked for in location.state.from
  const from = location.state?.from;

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    role: ''
  });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // useRef gives direct access to the actual <input> DOM node (not React state).
  // We call the browser's native .focus() method on it once, right after the
  // page mounts, so the cursor is already in the email field for the user.
  const emailInputRef = useRef(null);

  useEffect(() => {
    emailInputRef.current.focus();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  // Validate a field when the user leaves it (blur).
  const handleBlur = (e) => {
    const { name, value } = e.target;
    setErrors(prev => ({ ...prev, [name]: RULES[name](value) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = validateForm(RULES, formData);
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setIsSubmitting(true);
    setSubmitError('');
    try {
      // Ask the backend to check the email + password. It answers with a token and the user.
      const { token, user } = await loginUser(formData.email.trim(), formData.password);

      // The role buttons are just a check: the account's real role comes from the database.
      if (user.role !== formData.role) {
        setSubmitError(`This is a ${user.role} account. Please select "${user.role}" and try again.`);
        return;
      }
      login(user, token);
      await loadProfilesAfterLogin(user, updateProfile, updateCompany);   // this person's real profile from the database

      // Go back to the page they wanted — but only if it belongs to the role they just logged in as
      // (a student must not be sent to a /recruiter/... page). Otherwise use their own dashboard.
      if (from && from.pathname.startsWith(`/${user.role}/`)) {
        navigate(from.pathname + from.search, { replace: true });
      } else {
        navigate(`/${user.role}/dashboard`);
      }
    } catch (error) {
      setSubmitError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <>
      <Navbar />

      <div className="login-page">
        <div className="login-container">
          <div className="login-box card">
            <div className="login-header">
              <h1>Welcome back</h1>
              <p>Sign in to continue your journey</p>
            </div>

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="email">Email address</label>
                <div className="input-wrapper">
                  <span className="input-icon"><Icon name="mail" /></span>
                  <input
                    ref={emailInputRef}
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="you@example.com"
                    className={errors.email ? 'error' : ''}
                  />
                </div>
                {errors.email && <span className="error-text">{errors.email}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="password">Password</label>
                <div className="input-wrapper">
                  <span className="input-icon"><Icon name="lock" /></span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="Enter your password"
                    className={errors.password ? 'error' : ''}
                  />
                  <button
                    type="button"
                    className="toggle-password"
                    onClick={togglePasswordVisibility}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? 'hide' : 'show'}
                  </button>
                </div>
                {errors.password && <span className="error-text">{errors.password}</span>}
              </div>

              <div className="form-group">
                <div className="role-group">
                  <button
                    type="button"
                    className={`role-btn ${formData.role === 'student' ? 'active' : ''}`}
                    onClick={() => setFormData(prev => ({ ...prev, role: 'student' }))}
                  >
                    <span className="role-icon"><Icon name="graduation" /></span>
                    <span>Student</span>
                  </button>
                  <button
                    type="button"
                    className={`role-btn ${formData.role === 'recruiter' ? 'active' : ''}`}
                    onClick={() => setFormData(prev => ({ ...prev, role: 'recruiter' }))}
                  >
                    <span className="role-icon"><Icon name="building" /></span>
                    <span>Recruiter</span>
                  </button>
                </div>
                {errors.role && <span className="error-text">{errors.role}</span>}
              </div>

              {submitError && <InlineMessage type="error">{submitError}</InlineMessage>}

              <button type="submit" className="btn btn-primary login-btn" disabled={isSubmitting}>
                {isSubmitting ? 'Signing in...' : 'Sign in'}
              </button>
            </form>

            <div className="login-footer">
              <p>
                New here? <Link to="/register">Create an account</Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default Login;