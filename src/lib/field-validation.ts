import type { ApplicationField } from '@/types';

/** Max characters per field type; keeps exports readable and stops abuse. */
export const MAX_LENGTH: Record<ApplicationField['type'], number> = {
  STRING: 300,
  LONG_TEXT: 3000,
  INTEGER: 12,
  PHONE: 20,
  EMAIL: 254,
  URL: 500,
  SELECT: 200,
};

/**
 * Shared by the application form (client) and submission service (server).
 * Returns an error message for a non-empty value, or null when it is valid.
 * Empty/required checks are handled separately by the caller.
 */
export function validateFieldValue(field: Pick<ApplicationField, 'label' | 'type' | 'options'>, raw: unknown): string | null {
  const value = String(raw ?? '').trim();
  if (!value) return null;

  if (value.length > MAX_LENGTH[field.type]) {
    return `${field.label} must be at most ${MAX_LENGTH[field.type]} characters.`;
  }

  switch (field.type) {
    case 'INTEGER':
      return /^-?\d+$/.test(value) ? null : `${field.label} must be a whole number.`;
    case 'PHONE':
      return /^\+?[\d\s-]{10,16}$/.test(value) && value.replace(/\D/g, '').length >= 10
        ? null
        : `${field.label} must be a valid phone number (at least 10 digits).`;
    case 'EMAIL':
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? null : `${field.label} must be a valid email address.`;
    case 'URL':
      try {
        const url = new URL(value);
        return url.protocol === 'http:' || url.protocol === 'https:'
          ? null
          : `${field.label} must start with http:// or https://`;
      } catch {
        return `${field.label} must be a full link, e.g. https://github.com/username`;
      }
    case 'SELECT':
      return field.options?.includes(value) ? null : `Please choose one of the options for ${field.label}.`;
    default:
      return null;
  }
}
