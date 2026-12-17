import { useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { CompanyContext } from '../../context/CompanyContext';
import { useDispatch } from 'react-redux';
import { postJob } from '../../store/jobsSlice';
import { formatStipend } from '../../utils/jobs';
import FormInput from '../../components/FormInput';
import {
  required,
  minLength,
  isPositiveInteger,
  notInPast,
  validateForm
} from '../../utils/validators';
import Loader from '../../components/Loader';
import ErrorMessage from '../../components/ErrorMessage';
import '../../components/Feedback.css';
import './PostJob.css';
import Icon from '../../components/Icon';

const JOB_TYPES = ['Full-time', 'Part-time', 'Internship'];

// One rule per field: returns an error message, or '' when the value is fine.
const RULES = {
  title: (v) => required(v, 'Job title') || minLength(v, 3, 'Job title'),
  type: (v) => required(v, 'Job type'),
  location: (v) => required(v, 'Location'),
  openings: (v) => required(v, 'Openings') || isPositiveInteger(v, 'Openings'),
  stipend: (v) =>
    String(v).trim() === '' || (Number.isInteger(Number(v)) && Number(v) >= 0)
      ? ''
      : 'Stipend must be a whole number of rupees per month',
  deadline: (v) => required(v, 'Application deadline') || notInPast(v, 'Deadline'),
  description: (v) => required(v, 'Description') || minLength(v, 10, 'Description')
};

function PostJob() {
  const { company } = useContext(CompanyContext);
  const dispatch = useDispatch();

  const [formData, setFormData] = useState({
    title: '',
    type: '',
    location: '',
    openings: '1',
    stipend: '',
    deadline: '',
    skills: [],
    description: ''
  });

  const [skillInput, setSkillInput] = useState('');
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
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

  const handleSkillKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const newSkill = skillInput.trim();
      if (newSkill && !formData.skills.includes(newSkill)) {
        setFormData((prev) => ({ ...prev, skills: [...prev.skills, newSkill] }));
      }
      setSkillInput('');
    }
  };

  const removeSkill = (skillToRemove) =>
    setFormData((prev) => ({
      ...prev,
      skills: prev.skills.filter((skill) => skill !== skillToRemove)
    }));

  // `e` is optional so the Retry button can call this without a form event.
  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    // Jobs are listed under the company name, so it must exist before posting.
    if (!company.companyName.trim()) {
      setSubmitError('Add your company name in Company Profile before posting a job.');
      return;
    }

    // Validate every field on submit; stop here if anything is invalid.
    const newErrors = validateForm(RULES, formData);
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setIsSubmitting(true);
    setSubmitError('');
    setSuccessMessage('');
    try {
      // Sends the job to the backend. .unwrap() makes a failed request throw, so the catch below shows it.
      await dispatch(postJob(formData)).unwrap();

      // Reset form to initial state for the next job posting
      setFormData({
        title: '',
        type: '',
        location: '',
        openings: '1',
        stipend: '',
        deadline: '',
        skills: [],
        description: ''
      });
      setSkillInput('');
      setErrors({});
      setSuccessMessage('Job posted successfully!');
    } catch (error) {
      setSubmitError(error.message); // form data is kept so nothing the recruiter typed is lost
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="post-job">
      <div className="post-job-header">
        <h1>Post a Job</h1>
        <p>Fill in the details below to publish a new opening</p>
      </div>

      {/* Jobs are listed under the company name, so posting needs one (see utils/recruiter.js) */}
      {!company.companyName.trim() && (
        <div className="error-message" role="alert">
          <span>
            <Icon name="warning" /> Add your company name in{' '}
            <Link to="/recruiter/company-profile">Company Profile</Link> before posting a job.
          </span>
        </div>
      )}

      <div className="post-job-layout">
        {/* Left: Live Preview */}
        <div className="soft-card preview-card">
          <span className="preview-label">Live Preview</span>
          <div className="preview-job">
            <div className="preview-logo">
              <Icon name="building" />
            </div>
            <div>
              <h3>{formData.title || 'Job Title'}</h3>
              <span className="preview-company">{company.companyName || 'Your Company'}</span>
            </div>
          </div>

          <div className="preview-tags">
            {formData.type && (
              <span className="preview-tag preview-tag-accent">{formData.type}</span>
            )}
            {formData.location && (
              <span className="preview-tag">
                <Icon name="location" /> {formData.location}
              </span>
            )}
          </div>

          {formData.skills.length > 0 && (
            <div className="preview-tags">
              {formData.skills.map((skill) => (
                <span key={skill} className="preview-tag">
                  {skill}
                </span>
              ))}
            </div>
          )}

          <div className="preview-footer">
            <span className="preview-stipend">
              {formData.stipend ? formatStipend(formData.stipend) : 'Stipend not set'}
            </span>
            <span className="preview-openings">
              {formData.openings || '0'} opening{formData.openings === '1' ? '' : 's'}
            </span>
          </div>
        </div>

        {/* Right: Form */}
        <form onSubmit={handleSubmit} className="post-job-form-stack" noValidate>
          <div className="soft-card">
            <h3 className="section-title">Job Details</h3>
            <div className="form-grid">
              <FormInput
                label="Job Title"
                name="title"
                icon="briefcase"
                value={formData.title}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.title}
                placeholder="e.g. Frontend Developer"
              />
              <FormInput
                label="Job Type"
                name="type"
                icon="folder"
                value={formData.type}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.type}
                as="select"
                options={JOB_TYPES}
                placeholder="Select type"
              />
              <FormInput
                label="Location"
                name="location"
                icon="location"
                value={formData.location}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.location}
                placeholder="e.g. Bengaluru or Remote"
              />
              <FormInput
                label="Number of Openings"
                name="openings"
                icon="users"
                value={formData.openings}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.openings}
                type="number"
                min="1"
              />
              <FormInput
                label="Stipend / Salary (₹ per month)"
                name="stipend"
                icon="money"
                value={formData.stipend}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.stipend}
                type="number"
                min="0"
                placeholder="e.g. 90000"
              />
              <FormInput
                label="Application Deadline"
                name="deadline"
                icon="calendar"
                value={formData.deadline}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.deadline}
                type="date"
              />
            </div>
          </div>

          <div className="soft-card">
            <h3 className="section-title">Skills & Description</h3>
            <div className="form-group">
              <label htmlFor="skills">Required Skills (Press Enter to add)</label>
              <div className="skills-container input-wrapper">
                <span className="input-icon">
                  <Icon name="zap" />
                </span>
                <div className="skills-chip-area">
                  {formData.skills.map((skill) => (
                    <span key={skill} className="skill-chip">
                      {skill}
                      <button
                        type="button"
                        className="chip-remove"
                        onClick={() => removeSkill(skill)}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                  <input
                    type="text"
                    id="skills"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={handleSkillKeyDown}
                    placeholder={formData.skills.length === 0 ? 'React, SQL, Communication...' : ''}
                    className="skill-borderless-input"
                  />
                </div>
              </div>
            </div>

            <FormInput
              label="Job Description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.description}
              as="textarea"
              rows="5"
              placeholder="Responsibilities, requirements, and anything candidates should know..."
              groupStyle={{ marginTop: '18px' }}
            />
          </div>

          {successMessage && (
            <div className="success-message">
              <Icon name="success" /> {successMessage}{' '}
              <Link to="/recruiter/manage-jobs">View in Manage Jobs →</Link>
            </div>
          )}
          {submitError && <ErrorMessage message={submitError} onRetry={handleSubmit} />}

          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary post-job-btn"
              disabled={isSubmitting || !company.companyName.trim()}
            >
              {isSubmitting ? <Loader text="Posting..." /> : 'Post Job'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default PostJob;
