import { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { CompanyContext } from '../../context/CompanyContext';
import { StudentProfileContext } from '../../context/StudentProfileContext';
import { loadProfilesAfterLogin } from '../../utils/syncProfiles';
import { registerUser } from '../../services/api';
import InlineMessage from '../../components/InlineMessage';
import { required, minLength, isEmail, validateForm } from '../../utils/validators';
import Navbar from '../../components/Navbar';
import './Register.css';
import Icon from '../../components/Icon';

// One rule per field. The second argument is the whole form , for rules that depend on other fields.
const RULES = {
  name: (v) => required(v, 'Full name'),
  companyName: (v, data) => (data.role === 'recruiter' ? required(v, 'Company name') : ''),
  email: (v) => required(v, 'Email') || isEmail(v),
  password: (v) => required(v, 'Password') || minLength(v, 6, 'Password'),
  confirmPassword: (v, data) => (v === data.password ? '' : 'Passwords do not match'),
  role: (v) => (v ? '' : 'Please select an account type')
};

function Register() {
  const { login } = useContext(AuthContext);
  const { updateCompany } = useContext(CompanyContext);
  const { updateProfile } = useContext(StudentProfileContext);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: '',
    companyName: ''
  });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  // Validate a field when the user leaves it (blur).
  const handleBlur = (e) => {
    const { name, value } = e.target;
    if (!RULES[name]) return;
    setErrors((prev) => ({ ...prev, [name]: RULES[name](value, { ...formData, [name]: value }) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = validateForm(RULES, formData);
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setIsSubmitting(true);
    setSubmitError('');
    try {
      // The backend creates the account (and the company, for recruiters) and returns a token.
      // Registering also logs the person in immediately (no email verification step).
      const { token, user } = await registerUser({
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
        role: formData.role,
        companyName: formData.companyName.trim()
      });
      login(user, token);

      // Load the new account's profile (name for students, company name for recruiters)
      // so the pages start with this person's data and nothing left from another user.
      await loadProfilesAfterLogin(user, updateProfile, updateCompany);

      navigate(`/${user.role}/dashboard`);
    } catch (error) {
      setSubmitError(error.message); // e.g. "An account with this email already exists"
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

      <div className="register-page">
        <div className="register-container">
          <div className="register-box card">
            <div className="register-header">
              <h1>Create an account</h1>
              <p>Join Placify as a Student or Recruiter</p>
            </div>

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <div className="role-group">
                  <button
                    type="button"
                    className={`role-btn ${formData.role === 'student' ? 'active' : ''}`}
                    onClick={() => {
                      setFormData((prev) => ({ ...prev, role: 'student' }));
                      setErrors((prev) => ({ ...prev, role: '' }));
                    }}
                  >
                    <span className="role-icon">
                      <Icon name="graduation" />
                    </span>
                    <span>Student</span>
                  </button>
                  <button
                    type="button"
                    className={`role-btn ${formData.role === 'recruiter' ? 'active' : ''}`}
                    onClick={() => {
                      setFormData((prev) => ({ ...prev, role: 'recruiter' }));
                      setErrors((prev) => ({ ...prev, role: '' }));
                    }}
                  >
                    <span className="role-icon">
                      <Icon name="building" />
                    </span>
                    <span>Recruiter</span>
                  </button>
                </div>
                {errors.role && <span className="error-text">{errors.role}</span>}
              </div>

              {formData.role === 'recruiter' && (
                <div className="form-group">
                  <label htmlFor="companyName">Company Name</label>
                  <div className="input-wrapper">
                    <span className="input-icon">
                      <Icon name="building" />
                    </span>
                    <input
                      type="text"
                      id="companyName"
                      name="companyName"
                      value={formData.companyName}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      placeholder="Acme Corp"
                      className={errors.companyName ? 'error' : ''}
                    />
                  </div>
                  {errors.companyName && <span className="error-text">{errors.companyName}</span>}
                </div>
              )}

              <div className="form-group">
                <label htmlFor="name">Full Name</label>
                <div className="input-wrapper">
                  <span className="input-icon">
                    <Icon name="user" />
                  </span>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="John Doe"
                    className={errors.name ? 'error' : ''}
                  />
                </div>
                {errors.name && <span className="error-text">{errors.name}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="email">Email address</label>
                <div className="input-wrapper">
                  <span className="input-icon">
                    <Icon name="mail" />
                  </span>
                  <input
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
                  <span className="input-icon">
                    <Icon name="lock" />
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="Create a password"
                    className={errors.password ? 'error' : ''}
                  />
                  <button
                    type="button"
                    className="toggle-password"
                    onClick={togglePasswordVisibility}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                {errors.password && <span className="error-text">{errors.password}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="confirmPassword">Confirm Password</label>
                <div className="input-wrapper">
                  <span className="input-icon">
                    <Icon name="lock" />
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="confirmPassword"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="Confirm your password"
                    className={errors.confirmPassword ? 'error' : ''}
                  />
                </div>
                {errors.confirmPassword && (
                  <span className="error-text">{errors.confirmPassword}</span>
                )}
              </div>

              {submitError && <InlineMessage type="error">{submitError}</InlineMessage>}

              <button
                type="submit"
                className="btn btn-primary register-btn"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Creating account...' : 'Create Account'}
              </button>
            </form>

            <div className="register-footer">
              <p>
                Already have an account? <Link to="/login">Sign in</Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default Register;
