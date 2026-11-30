export const ROLES = {
  PATIENT: "patient",
  DOCTOR: "doctor",
  ADMIN: "admin",
};

export const ROLE_OPTIONS = [
  { label: "Patient", value: ROLES.PATIENT },
  { label: "Doctor", value: ROLES.DOCTOR },
  { label: "Admin", value: ROLES.ADMIN },
];

export const REGISTER_ROLE_OPTIONS = [
  { label: "Patient", value: ROLES.PATIENT },
  { label: "Doctor", value: ROLES.DOCTOR },
];

export const APPOINTMENT_STATUSES = [
  "pending",
  "confirmed",
  "cancelled",
  "completed",
];

export const ANALYSIS_STATUSES = ["pending", "reviewed"];
