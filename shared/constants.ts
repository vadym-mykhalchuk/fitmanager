export const NOTIFICATION_TYPES = ['info', 'success', 'warning', 'error'] as const;
export const SIMPLE_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const DEFAULT_SETTINGS = {
  expirationThreshold: 7,
  clubName: 'FitManager HQ',
  contactEmail: 'hq@fit.ua',
  address: 'вул. Спортивна, 1, Київ',
  currentPlan: 'ENTERPRISE',
} as const;
