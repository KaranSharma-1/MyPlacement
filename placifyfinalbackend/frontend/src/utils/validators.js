// Shared validation rules. Every checker takes a value and returns an error
// message (string) or '' when the value is fine, so they can be chained with ||
// e.g.  required(v, 'Email') || isEmail(v)   -> the first error found wins.

export const required = (value, label) =>
  String(value ?? '').trim() ? '' : `${label} is required`;

export const minLength = (value, min, label) =>
  String(value).trim().length >= min ? '' : `${label} must be at least ${min} characters`;

export const maxLength = (value, max, label) =>
  String(value).length <= max ? '' : `${label} must be at most ${max} characters`;

export const isEmail = (value) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? '' : 'Please enter a valid email';

// Accepts "9876543210", "+91 98765 43210", "98765-43210" — digits only are counted.
export const isPhone = (value) => {
  let digits = value.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  return digits.length === 10 ? '' : 'Enter a valid 10-digit phone number';
};

export const isUrl = (value) => {
  try {
    const url = new URL(value);   // throws if the text is not a proper URL
    return url.protocol === 'http:' || url.protocol === 'https:' ? '' : 'URL must start with http:// or https://';
  } catch {
    return 'Please enter a valid URL (e.g. https://example.com)';
  }
};

export const isEnrollmentNo = (value) =>
  /^[A-Za-z0-9]{6,15}$/.test(value) ? '' : 'Enter a valid enrollment number (6-15 letters/digits)';

export const inRange = (value, min, max, label) => {
  const number = Number(value);
  return !Number.isNaN(number) && number >= min && number <= max
    ? '' : `${label} must be between ${min} and ${max}`;
};

export const isPositiveInteger = (value, label) =>
  Number.isInteger(Number(value)) && Number(value) >= 1 ? '' : `${label} must be a whole number of 1 or more`;

// For <input type="date"> values like "2026-10-30". Today is allowed, the past is not.
export const notInPast = (isoDate, label) => {
  const [year, month, day] = isoDate.split('-').map(Number);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(year, month - 1, day) >= today ? '' : `${label} cannot be in the past`;
};

// Makes a field optional: empty is fine, but if something is typed it must pass `check`.
export const optional = (value, check) =>
  String(value ?? '').trim() ? check(value) : '';

// Runs every rule against the form data and collects the errors.
// rules = { fieldName: (value, allData) => errorMessage or '' }
// Returns an object like { email: 'Email is required' } — empty object means valid.
export function validateForm(rules, data) {
  const errors = {};
  for (const name in rules) {
    const message = rules[name](data[name], data);
    if (message) errors[name] = message;
  }
  return errors;
}