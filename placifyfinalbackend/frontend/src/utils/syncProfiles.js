// After login/register, load the person's REAL profile from the database into the
// profile contexts, so one user never sees another user's data left in this browser.
import { fetchStudentProfile, fetchCompanyProfile } from '../services/api';

export async function loadProfilesAfterLogin(user, updateProfile, updateCompany) {
  try {
    if (user.role === 'student') {
      const { email, ...profile } = await fetchStudentProfile();   // email is not a profile-form field
      void email;
      updateProfile(profile);
    } else {
      updateCompany(await fetchCompanyProfile());
    }
  } catch {
    // Login itself already worked; if the profile can't load, the pages simply start empty.
  }
}
