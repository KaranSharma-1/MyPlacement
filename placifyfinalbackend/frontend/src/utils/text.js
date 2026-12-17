// "1 Job" / "3 Jobs" — adds an "s" unless the count is exactly 1.
export const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

// Turns a job type into the CSS class suffix: "Full-time" -> "fulltime", "Internship" -> "internship".
export const typeClass = (type) =>
  String(type ?? '')
    .toLowerCase()
    .replace('-', '');
