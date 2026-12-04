export const OFFICIAL_STUDENT_EMAIL_ERROR =
  "Please use your official university email (@students.au.edu.pk).";

export function isOfficialStudentEmail(email) {
  return String(email || "")
    .trim()
    .toLowerCase()
    .endsWith("@students.au.edu.pk");
}

export function getGoogleCredentialEmail(credential) {
  try {
    const payload = credential.split(".")[1];
    if (!payload) return "";
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    const claims = JSON.parse(window.atob(padded));
    return typeof claims.email === "string" ? claims.email : "";
  } catch {
    return "";
  }
}
