// Profile strength = how many of the profile fields are filled in (plus the resume), as a percentage.
// Used by BOTH the Profile page and the Student Dashboard so the two always show the same number.
export const PROFILE_FIELDS = [
  'fullName',
  'phone',
  'enrollmentNo',
  'branch',
  'batch',
  'cgpa',
  'skills',
  'portfolio'
];

export function profileStrength(profile, hasResume) {
  const filledFields =
    PROFILE_FIELDS.filter((field) =>
      Array.isArray(profile[field])
        ? profile[field].length > 0
        : String(profile[field] ?? '').trim()
    ).length + (hasResume ? 1 : 0);

  return Math.round((filledFields / (PROFILE_FIELDS.length + 1)) * 100);
}
