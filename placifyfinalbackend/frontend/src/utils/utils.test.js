// Unit tests for the small pure helper functions: same input -> same output, no screen needed.
import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  required,
  isEmail,
  isPhone,
  isUrl,
  inRange,
  notInPast,
  optional,
  validateForm
} from './validators';
import { formatDate, isDeadlinePassed, isJobOpen } from './dates';
import { formatStipend, toFrontendJob } from './jobs';
import { matchJob, recommendJobs } from './recommend';
import { jobsOfCompany, applicationsForJobs } from './recruiter';
import { plural, typeClass } from './text';

describe('validators', () => {
  it('required() rejects empty and whitespace-only values', () => {
    expect(required('', 'Name')).toBe('Name is required');
    expect(required('   ', 'Name')).toBe('Name is required');
    expect(required('Aisha', 'Name')).toBe('');
  });

  it('isEmail() accepts real emails and rejects broken ones', () => {
    expect(isEmail('aisha@example.com')).toBe('');
    expect(isEmail('aisha@')).not.toBe('');
    expect(isEmail('no-at-sign.com')).not.toBe('');
  });

  it('isPhone() counts only the digits and accepts a +91 prefix', () => {
    expect(isPhone('9876543210')).toBe('');
    expect(isPhone('+91 98765 43210')).toBe('');
    expect(isPhone('12345')).not.toBe('');
  });

  it('isUrl() only allows http and https links', () => {
    expect(isUrl('https://example.com')).toBe('');
    expect(isUrl('ftp://example.com')).not.toBe('');
    expect(isUrl('not a url')).not.toBe('');
  });

  it('inRange() checks the number is between min and max (CGPA 0-10)', () => {
    expect(inRange('8.5', 0, 10, 'CGPA')).toBe('');
    expect(inRange('10', 0, 10, 'CGPA')).toBe('');
    expect(inRange('11', 0, 10, 'CGPA')).not.toBe('');
    expect(inRange('abc', 0, 10, 'CGPA')).not.toBe('');
  });

  it('optional() allows an empty value but checks a typed one', () => {
    expect(optional('', isEmail)).toBe('');
    expect(optional('bad', isEmail)).not.toBe('');
  });

  it('validateForm() collects only the fields that failed', () => {
    const rules = {
      email: (v) => required(v, 'Email') || isEmail(v),
      name: (v) => required(v, 'Name')
    };
    expect(validateForm(rules, { email: 'bad', name: 'Aisha' })).toEqual({
      email: 'Please enter a valid email'
    });
    expect(validateForm(rules, { email: 'a@b.com', name: 'Aisha' })).toEqual({});
  });

  it('notInPast() rejects yesterday but accepts a future date', () => {
    expect(notInPast('2099-01-01', 'Deadline')).toBe('');
    expect(notInPast('2000-01-01', 'Deadline')).toBe('Deadline cannot be in the past');
  });
});

describe('dates', () => {
  afterEach(() => vi.useRealTimers());

  it('formatDate() turns a database date into the text the app shows', () => {
    expect(formatDate('2026-11-20')).toBe('Nov 20, 2026');
    expect(formatDate('')).toBe('');
  });

  it('isDeadlinePassed() treats the deadline day itself as still open', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 20, 15, 0)); // 20 Nov 2026, 3 pm
    expect(isDeadlinePassed('Nov 20, 2026')).toBe(false); // same day: still open
    expect(isDeadlinePassed('Nov 19, 2026')).toBe(true); // yesterday: closed
  });

  it('isJobOpen() needs the job Active AND the deadline not passed', () => {
    expect(isJobOpen({ status: 'Active', deadline: 'Dec 31, 2099' })).toBe(true);
    expect(isJobOpen({ status: 'Closed', deadline: 'Dec 31, 2099' })).toBe(false);
    expect(isJobOpen({ status: 'Active', deadline: 'Jan 01, 2000' })).toBe(false);
  });
});

describe('job formatting (backend -> screen)', () => {
  it('formatStipend() uses Indian digit grouping and handles "not disclosed"', () => {
    expect(formatStipend(150000)).toBe('₹1,50,000/mo');
    expect(formatStipend(0)).toBe('Not disclosed');
  });

  it('toFrontendJob() formats stipend and deadline but keeps the other fields', () => {
    const job = toFrontendJob({
      id: 1,
      title: 'Dev',
      stipend: 25000,
      deadline: '2026-11-20',
      skills: ['React']
    });
    expect(job).toMatchObject({
      id: 1,
      title: 'Dev',
      stipend: '₹25,000/mo',
      deadline: 'Nov 20, 2026',
      skills: ['React']
    });
  });
});

describe('skill matching', () => {
  it('matchJob() ignores capital letters and gives a percentage', () => {
    const result = matchJob(['react', 'CSS'], ['React', 'CSS', 'Node.js', 'SQL']);
    expect(result.matched).toEqual(['React', 'CSS']);
    expect(result.missing).toEqual(['Node.js', 'SQL']);
    expect(result.percent).toBe(50);
  });

  it('matchJob() gives 0% for a job that lists no skills', () => {
    expect(matchJob(['React'], []).percent).toBe(0);
  });

  it('recommendJobs() skips closed jobs and non-matches, best match first', () => {
    const open = 'Dec 31, 2099';
    const jobs = [
      { id: 1, status: 'Active', deadline: open, skills: ['React', 'CSS', 'SQL', 'Go'] }, // 50%
      { id: 2, status: 'Active', deadline: open, skills: ['React'] }, // 100%
      { id: 3, status: 'Closed', deadline: open, skills: ['React'] }, // closed
      { id: 4, status: 'Active', deadline: open, skills: ['Figma'] } // no match
    ];
    expect(recommendJobs(jobs, ['React', 'CSS']).map((r) => r.job.id)).toEqual([2, 1]);
  });
});

describe('recruiter helpers', () => {
  const jobs = [
    { id: 1, company: 'TechCorp' },
    { id: 2, company: 'DesignHub' }
  ];

  it('jobsOfCompany() matches the company name ignoring case and spaces', () => {
    expect(jobsOfCompany(jobs, '  techcorp ')).toEqual([jobs[0]]);
    expect(jobsOfCompany(jobs, '')).toEqual([]);
  });

  it('applicationsForJobs() keeps only applications to the given jobs', () => {
    const applications = [
      { id: 1, jobId: 1 },
      { id: 2, jobId: 2 }
    ];
    expect(applicationsForJobs(applications, [jobs[0]])).toEqual([applications[0]]);
  });
});

describe('text helpers', () => {
  it('plural() adds an s unless the count is 1', () => {
    expect(plural(1, 'Job')).toBe('1 Job');
    expect(plural(3, 'Job')).toBe('3 Jobs');
    expect(plural(0, 'Job')).toBe('0 Jobs');
  });

  it('typeClass() makes a CSS-friendly name', () => {
    expect(typeClass('Full-time')).toBe('fulltime');
    expect(typeClass('Internship')).toBe('internship');
  });
});
