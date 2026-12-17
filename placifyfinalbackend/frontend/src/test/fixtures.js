// Small fake data used by many tests (same shape the pages receive from the store).
export const studentUser = {
  id: 1,
  email: 'aisha@example.com',
  role: 'student',
  name: 'Aisha Khan'
};
export const recruiterUser = {
  id: 5,
  email: 'recruiter.techcorp@example.com',
  role: 'recruiter',
  name: 'Tara Recruiter'
};

// A date far in the future so these jobs stay "open" whenever the tests run.
const FAR_FUTURE = 'Dec 31, 2099';

export const jobs = [
  {
    id: 1,
    title: 'Frontend Developer',
    company: 'TechCorp',
    type: 'Full-time',
    location: 'Bengaluru',
    stipend: '₹1,20,000/mo',
    logo: '💻',
    status: 'Active',
    deadline: FAR_FUTURE,
    skills: ['React', 'CSS']
  },
  {
    id: 2,
    title: 'UI/UX Intern',
    company: 'DesignHub',
    type: 'Internship',
    location: 'Remote',
    stipend: '₹25,000/mo',
    logo: '🎨',
    status: 'Active',
    deadline: FAR_FUTURE,
    skills: ['Figma']
  },
  {
    id: 3,
    title: 'Backend Engineer',
    company: 'TechCorp',
    type: 'Full-time',
    location: 'Pune',
    stipend: '₹1,50,000/mo',
    logo: '⚙️',
    status: 'Closed',
    deadline: FAR_FUTURE,
    skills: ['Node.js']
  }
];

export const applications = [
  {
    id: 10,
    jobId: 1,
    status: 'Applied',
    appliedDate: 'Nov 10, 2026',
    studentName: 'Aisha Khan',
    studentEmail: 'aisha@example.com'
  },
  {
    id: 11,
    jobId: 2,
    status: 'Shortlisted',
    appliedDate: 'Nov 11, 2026',
    studentName: 'Aisha Khan',
    studentEmail: 'aisha@example.com'
  },
  {
    id: 12,
    jobId: 1,
    status: 'Rejected',
    appliedDate: 'Nov 12, 2026',
    studentName: 'Rohan Mehta',
    studentEmail: 'rohan@example.com'
  }
];

export const emptyProfile = {
  fullName: '',
  phone: '',
  enrollmentNo: '',
  branch: '',
  batch: '',
  cgpa: '',
  skills: [],
  portfolio: '',
  resumeFileName: ''
};
