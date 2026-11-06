import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Utility to merge tailwind classes safely
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Safely parse JSON strings with a fallback value
 */
export function safeJsonParse<T>(jsonString: string | null | undefined, fallback: T): T {
  if (!jsonString) return fallback;
  try {
    return JSON.parse(jsonString) as T;
  } catch (error) {
    console.warn('Failed to parse JSON:', error);
    return fallback;
  }
}

/**
 * Generate a unique ID using cryptographically secure random values where available
 */
export function generateId(prefix: string = ''): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}${crypto.randomUUID()}`;
  }
  
  // Fallback for older environments
  const array = new Uint32Array(4);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(array);
  } else {
    // Last resort fallback (non-secure but unique enough for local IDs)
    for (let i = 0; i < 4; i++) {
      array[i] = Math.floor(Math.random() * 0xFFFFFFFF);
    }
  }
  
  const hex = Array.from(array).map(b => b.toString(16).padStart(8, '0')).join('');
  return `${prefix}${hex}`;
}
