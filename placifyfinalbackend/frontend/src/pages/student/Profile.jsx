import { useState, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { StudentProfileContext } from '../../context/StudentProfileContext';
import { saveStudentProfile } from '../../services/api';
import FormInput from '../../components/FormInput';
import { profileStrength } from '../../utils/profile';
import { MAX_RESUME_BYTES, readFileAsDataUrl, saveResume } from '../../utils/resumes';
import {
  required,
  minLength,
  isPhone,
  isUrl,
  isEnrollmentNo,
  inRange,
  optional,
  validateForm
} from '../../utils/validators';
import Loader from '../../components/Loader';
import ErrorMessage from '../../components/ErrorMessage';
import '../../components/Feedback.css';
import './Profile.css';
import Icon from '../../components/Icon';

// These 15 names must match the branch_name column of the `branches` table in the database exactly,
// because the server looks the branch up by name when the profile is saved.
const BRANCHES = [
  'Computer Science & Engineering',
  'Information Technology',
  'Electronics & Communication',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Chemical Engineering',
  'Aerospace Engineering',
  'Biotechnology',
  'Data Science & Artificial Intelligence',
  'Cybersecurity',
  'Robotics & Automation',
  'Software Engineering',
  'Telecommunication Engineering',
  'Instrumentation & Control'
];

// One rule per field: returns an error message, or '' when the value is fine.
const RULES = {
  fullName: (v) => required(v, 'Full name') || minLength(v, 2, 'Full name'),
  phone: (v) => required(v, 'Phone number') || isPhone(v),
  enrollmentNo: (v) => optional(v, isEnrollmentNo),
  branch: (v) => required(v, 'Branch'),
  batch: (v) => required(v, 'Batch') || inRange(v, 2020, 2040, 'Batch'),
  cgpa: (v) => required(v, 'CGPA') || inRange(v, 0, 10, 'CGPA'),
  portfolio: (v) => optional(v, isUrl)
};

function Profile() {
  const { user, updateUser } = useContext(AuthContext);
  const { profile, updateProfile } = useContext(StudentProfileContext);

  const [formData, setFormData] = useState({
    fullName: profile.fullName || user?.name || '',
    phone: profile.phone,
    enrollmentNo: profile.enrollmentNo,
    branch: profile.branch,
    batch: profile.batch,
    cgpa: profile.cgpa,
    skills: profile.skills,
    portfolio: profile.portfolio
  });

  const [errors, setErrors] = useState({});
  const [skillInput, setSkillInput] = useState('');
  const [resumeFile, setResumeFile] = useState(null); // { name, dataUrl } picked but not saved yet
  const [resumeError, setResumeError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleChange = (e) => {
    let { name, value } = e.target;
    // Cap the CGPA at 10 while typing
    if (name === 'cgpa' && value !== '' && parseFloat(value) > 10) {
      value = '10';
    }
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

  // Reads the chosen file now (FileReader is async) and keeps it until the form is saved.
  const handleResumeChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // lets the same file be picked again after an error
    if (!file) return;
    if (file.size > MAX_RESUME_BYTES) {
      setResumeError('Resume must be 1MB or smaller.');
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setResumeFile({ name: file.name, dataUrl });
      setResumeError('');
    } catch (error) {
      setResumeError(error.message);
    }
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
      ...formData,
      // Keep whichever resume name we have — a freshly picked file this
      // session, or the name already saved from a previous visit.
      resumeFileName: resumeFile ? resumeFile.name : profile.resumeFileName
    };
    try {
      await saveStudentProfile(updates);
      if (resumeFile) saveResume(user.email, resumeFile.name, resumeFile.dataUrl);
      updateProfile(updates);
      updateUser({ name: updates.fullName }); // the sidebar shows the name from the user
      setResumeFile(null);
      setSuccessMessage('Profile saved successfully!');
    } catch (error) {
      setSaveError(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  // Progress includes the resume file; the same helper powers the Student Dashboard.
  const progress = profileStrength(formData, Boolean(resumeFile || profile.resumeFileName));

  return (
    <div className="profile-dashboard">
      <div className="profile-header">
        <h1>My Profile</h1>
        <p>Manage your personal and academic details</p>
      </div>

      <div className="profile-layout">
        {/* Left Column: Summary Card */}
        <div className="soft-card">
          <div className="avatar-section">
            <div className="avatar-circle">
              <span className="avatar-emoji">
                <Icon name="graduation" />
              </span>
            </div>
            <h2>{formData.fullName || 'Student'}</h2>
            <span className="role-badge">Student Account</span>
          </div>

          <div className="profile-stats">
            <div className="stat-item">
              <span className="stat-icon">
                <Icon name="book" />
              </span>
              <div className="stat-text">
                <div className="stat-label">Branch</div>
                <div className="stat-value">{formData.branch || 'Not set'}</div>
              </div>
            </div>
            <div className="stat-item">
              <span className="stat-icon">
                <Icon name="target" />
              </span>
              <div className="stat-text">
                <div className="stat-label">CGPA</div>
                <div className="stat-value">{formData.cgpa || '0.0'}</div>
              </div>
            </div>
            <div className="stat-item">
              <span className="stat-icon">
                <Icon name="calendar" />
              </span>
              <div className="stat-text">
                <div className="stat-label">Batch</div>
                <div className="stat-value">{formData.batch || 'Not set'}</div>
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

        {/* Right Column: Form */}
        <form onSubmit={handleSubmit} className="profile-form-stack" noValidate>
          {/* Personal Details */}
          <div className="soft-card">
            <h3 className="section-title">Personal Details</h3>
            <div className="form-grid">
              <FormInput
                label="Full Name"
                name="fullName"
                icon="user"
                value={formData.fullName}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.fullName}
                placeholder="Your full name"
              />
              <FormInput
                label="Phone Number"
                name="phone"
                icon="phone"
                value={formData.phone}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.phone}
                type="tel"
                placeholder="+91 98765 43210"
              />
            </div>
          </div>

          {/* Academic Information */}
          <div className="soft-card">
            <h3 className="section-title">Academic Information</h3>
            <div className="form-grid">
              <FormInput
                label="Enrollment No."
                name="enrollmentNo"
                icon="note"
                value={formData.enrollmentNo}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.enrollmentNo}
                placeholder="e.g. 0827CS211000"
              />
              <FormInput
                label="Branch"
                name="branch"
                icon="landmark"
                value={formData.branch}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.branch}
                as="select"
                options={BRANCHES}
                placeholder="Select your branch"
              />
              <FormInput
                label="Batch (Graduation)"
                name="batch"
                icon="graduation"
                value={formData.batch}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.batch}
                type="number"
                placeholder="2025"
              />
              <FormInput
                label="Current CGPA"
                name="cgpa"
                icon="dashboard"
                value={formData.cgpa}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.cgpa}
                type="number"
                step="0.01"
                min="0"
                max="10"
                placeholder="8.50"
              />
            </div>
          </div>

          {/* Professional Setup */}
          <div className="soft-card">
            <h3 className="section-title">Professional Setup</h3>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="skills">Key Skills (Press Enter to add)</label>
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
                      placeholder={formData.skills.length === 0 ? 'React, Node, Python...' : ''}
                      className="skill-borderless-input"
                    />
                  </div>
                </div>
              </div>
              <FormInput
                label="Portfolio / LinkedIn URL"
                name="portfolio"
                icon="link"
                value={formData.portfolio}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.portfolio}
                type="url"
                placeholder="https://linkedin.com/in/username"
              />
            </div>

            <div className="form-group upload-group">
              <label>Resume / CV</label>
              <label className="file-upload-zone">
                <input type="file" accept=".pdf,.doc,.docx" onChange={handleResumeChange} hidden />
                <span className="upload-icon">
                  <Icon name="file" />
                </span>
                <span className="upload-text">
                  {resumeFile
                    ? resumeFile.name
                    : profile.resumeFileName || 'Click to upload your resume (PDF, DOCX)'}
                </span>
                <span className="upload-hint">Maximum file size: 1MB</span>
              </label>
              {resumeError && <span className="upload-error">{resumeError}</span>}
            </div>
          </div>

          {successMessage && (
            <div className="success-message">
              <Icon name="success" /> {successMessage}
            </div>
          )}
          {saveError && <ErrorMessage message={saveError} onRetry={handleSubmit} />}

          <div className="form-actions">
            <button type="submit" className="save-btn" disabled={isSaving}>
              {isSaving ? <Loader text="Saving Changes..." /> : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Profile;
