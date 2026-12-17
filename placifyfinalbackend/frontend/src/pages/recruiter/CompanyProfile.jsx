import { useState, useContext } from 'react';
import { useDispatch } from 'react-redux';
import { renameCompany } from '../../store/jobsSlice';
import { AuthContext } from '../../context/AuthContext';
import { CompanyContext } from '../../context/CompanyContext';
import { saveCompanyProfile } from '../../services/api';
import FormInput from '../../components/FormInput';
import {
  required,
  minLength,
  maxLength,
  isUrl,
  isEmail,
  optional,
  validateForm
} from '../../utils/validators';
import Loader from '../../components/Loader';
import ErrorMessage from '../../components/ErrorMessage';
import '../../components/Feedback.css';
import './CompanyProfile.css';
import Icon from '../../components/Icon';

const INDUSTRIES = [
  'Information Technology & Services',
  'Software Development',
  'Fintech & Financial Services',
  'E-Commerce & Retail',
  'Artificial Intelligence & Machine Learning',
  'Cybersecurity',
  'Telecommunications',
  'Healthcare & Life Sciences',
  'Automotive & Manufacturing',
  'EdTech & E-Learning',
  'Consulting & Business Services',
  'Consumer Electronics'
];

const COMPANY_SIZES = ['1-50 employees', '51-200 employees', '201-500 employees', '500+ employees'];

// One rule per field: returns an error message, or '' when the value is fine.
const RULES = {
  companyName: (v) => required(v, 'Company name') || minLength(v, 2, 'Company name'),
  industry: (v) => required(v, 'Industry'),
  companySize: (v) => required(v, 'Company size'),
  website: (v) => required(v, 'Website') || isUrl(v),
  location: (v) => required(v, 'Location'),
  hrContactName: (v) => required(v, 'HR contact name'),
  hrEmail: (v) => required(v, 'HR email') || isEmail(v),
  about: (v) => optional(v, (x) => maxLength(x, 500, 'Overview'))
};

function CompanyProfile() {
  const { user, updateUser } = useContext(AuthContext);
  const { company, updateCompany } = useContext(CompanyContext);
  const dispatch = useDispatch();

  const [formData, setFormData] = useState({
    companyName: company.companyName,
    industry: company.industry,
    companySize: company.companySize,
    website: company.website,
    location: company.location,
    // AuthContext loads `user` synchronously (from a lazy useState initializer,
    // not an effect), so it's already available here on the very first render —
    // no separate effect needed to sync these in after the fact.
    hrContactName: user?.name || '',
    hrEmail: user?.email || '',
    about: company.about
  });

  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Once a field shows an error, re-check it while typing so the message disappears as soon as it's fixed.
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: RULES[name](value) }));
  };

  // Validate a field when the user leaves it (blur).
  const handleBlur = (e) => {
    const { name, value } = e.target;
    if (RULES[name]) setErrors((prev) => ({ ...prev, [name]: RULES[name](value) }));
  };

  // `e` is optional so the Retry button can call this without a form event.
  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    // Validate every field on submit; stop here if anything is invalid.
    const newErrors = validateForm(RULES, formData);
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setIsSaving(true);
    setSaveError('');
    setSuccessMessage('');
    const updates = {
      companyName: formData.companyName,
      industry: formData.industry,
      companySize: formData.companySize,
      website: formData.website,
      location: formData.location,
      about: formData.about
    };
    try {
      await saveCompanyProfile(updates);
      // If the name changed, move the company's existing jobs to the new name so they stay visible.
      if (company.companyName && company.companyName !== updates.companyName) {
        dispatch(renameCompany({ from: company.companyName, to: updates.companyName }));
      }
      updateCompany(updates);
      updateUser({ companyName: updates.companyName });
      setSuccessMessage('Company profile updated successfully!');
    } catch (error) {
      setSaveError(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  // Calculate profile strength dynamically based on form fields
  const fields = Object.keys(formData);
  const filledCount = fields.filter((k) => Boolean(formData[k]?.toString().trim())).length;
  const progress = Math.round((filledCount / fields.length) * 100);

  return (
    <div className="profile-dashboard">
      <div className="profile-header">
        <h1>Company Profile</h1>
        <p>Manage your corporate identity and recruiter contact information</p>
      </div>

      <div className="profile-layout">
        {/* Left Column: Summary Card */}
        <div className="soft-card">
          <div className="avatar-section">
            <div className="avatar-circle">
              <span className="avatar-emoji">
                <Icon name="building" />
              </span>
            </div>
            <h2>{formData.companyName || 'Company Name'}</h2>
            <span className="role-badge">Recruiter Account</span>
          </div>

          <div className="profile-stats">
            <div className="stat-item">
              <span className="stat-icon">
                <Icon name="factory" />
              </span>
              <div className="stat-text">
                <span className="stat-label">Industry</span>
                <span className="stat-value">{formData.industry || 'Not set'}</span>
              </div>
            </div>
            <div className="stat-item">
              <span className="stat-icon">
                <Icon name="users" />
              </span>
              <div className="stat-text">
                <span className="stat-label">Company Size</span>
                <span className="stat-value">{formData.companySize || 'Not set'}</span>
              </div>
            </div>
            <div className="stat-item">
              <span className="stat-icon">
                <Icon name="location" />
              </span>
              <div className="stat-text">
                <span className="stat-label">Location</span>
                <span className="stat-value">{formData.location || 'Not set'}</span>
              </div>
            </div>
          </div>

          <div className="profile-progress">
            <div className="progress-header">
              <span>Profile Strength</span>
              <span className="progress-percentage">{progress}%</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${progress}%` }}></div>
            </div>
          </div>
        </div>

        {/* Right Column: Form Stack */}
        <form onSubmit={handleSubmit} className="profile-form-stack" noValidate>
          {/* Section 1: Corporate Details */}
          <div className="soft-card">
            <h3 className="section-title">Corporate Details</h3>
            <div className="form-grid">
              <FormInput
                label="Company Name"
                name="companyName"
                icon="building"
                value={formData.companyName}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.companyName}
                placeholder="e.g. Google, Infosys"
              />
              <FormInput
                label="Industry"
                name="industry"
                icon="factory"
                value={formData.industry}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.industry}
                as="select"
                options={INDUSTRIES}
                placeholder="Select industry"
              />
              <FormInput
                label="Company Size"
                name="companySize"
                icon="users"
                value={formData.companySize}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.companySize}
                as="select"
                options={COMPANY_SIZES}
                placeholder="Select company size"
              />
              <FormInput
                label="Official Website"
                name="website"
                icon="globe"
                value={formData.website}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.website}
                type="url"
                placeholder="https://company.com"
              />
            </div>
          </div>

          {/* Section 2: Contact & Location */}
          <div className="soft-card">
            <h3 className="section-title">Contact & Location</h3>
            <div className="form-grid">
              <FormInput
                label="Headquarters Location"
                name="location"
                icon="location"
                value={formData.location}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.location}
                placeholder="e.g. Bangalore, India"
              />
              <FormInput
                label="HR Contact Name"
                name="hrContactName"
                icon="user"
                value={formData.hrContactName}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.hrContactName}
                placeholder="Your full name"
              />
              <FormInput
                label="HR Contact Email"
                name="hrEmail"
                icon="mail"
                value={formData.hrEmail}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.hrEmail}
                type="email"
                placeholder="hr@company.com"
                groupStyle={{ gridColumn: '1 / -1' }}
              />
            </div>
          </div>

          {/* Section 3: About Company */}
          <div className="soft-card">
            <h3 className="section-title">About Company</h3>
            <FormInput
              label="Company Overview"
              name="about"
              value={formData.about}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.about}
              as="textarea"
              rows="4"
              placeholder="Briefly describe what your company does..."
            />
          </div>

          {successMessage && (
            <div className="success-message">
              <Icon name="success" /> {successMessage}
            </div>
          )}
          {saveError && <ErrorMessage message={saveError} onRetry={handleSubmit} />}

          <div className="form-actions">
            <button type="submit" className="save-btn" disabled={isSaving}>
              {isSaving ? <Loader text="Saving Changes..." /> : 'Save Company Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CompanyProfile;
