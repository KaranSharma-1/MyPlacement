// Mock "file storage" for resumes. A real backend would keep the file on a server (or S3) and
// give the recruiter a download URL. Here we keep each student's resume as a data URL in
// localStorage, in ONE place keyed by email, so applications only need to point to the student.
//
// Browsers can't store a File object in localStorage, so FileReader turns it into a text string first.
import { loadJSON } from './storage';

export const MAX_RESUME_BYTES = 1024 * 1024;   // 1 MB — localStorage only has about 5 MB in total
const KEY = 'resumes';

// Reads a File and resolves with its contents as a "data:application/pdf;base64,..." string.
export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read the file.'));
    reader.readAsDataURL(file);
  });
}

// Returns { name, dataUrl } for this student, or null if they never uploaded one.
export function getResume(email) {
  const all = loadJSON(KEY, {});
  const resume = all && typeof all === 'object' ? all[String(email).toLowerCase()] : null;
  return resume && resume.dataUrl ? resume : null;
}

// Throws if localStorage is full, so the caller can show an error instead of failing silently.
export function saveResume(email, name, dataUrl) {
  const all = loadJSON(KEY, {});
  all[String(email).toLowerCase()] = { name, dataUrl };
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    throw new Error('Not enough browser storage to save this resume. Try a smaller file.');
  }
}