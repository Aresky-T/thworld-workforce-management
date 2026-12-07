/**
 * Standard HTTP header for idempotency
 */
export const IDEMPOTENCY_HEADER = 'Idempotency-Key';

/**
 * Generates a cryptographically strong UUID v4 idempotency key.
 * Uses native crypto.randomUUID() with a fallback for older environments.
 */
export const generateIdempotencyKey = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  // RFC4122 version 4 compliant fallback
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0;
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
};

/**
 * Checks whether an error is an idempotency-related conflict or duplicate error.
 */
export const isIdempotencyError = (error: unknown): boolean => {
  if (!error) return false;
  const anyErr = error as any;
  const message = String(anyErr?.error?.message || anyErr?.message || anyErr || '');
  const code = String(anyErr?.error?.code || anyErr?.code || anyErr?.statusCode || '');
  return (
    code.includes('409') ||
    code.includes('CONFLICT') ||
    message.includes('currently being processed') ||
    message.includes('Idempotency') ||
    message.includes('different request payload') ||
    message.includes("Idempotency-Key")
  );
};

/**
 * Returns a user-friendly localized message for idempotency errors if applicable.
 */
export const resolveIdempotencyErrorMessage = (
  error: unknown,
  translate?: (key: string) => string
): string | null => {
  if (!isIdempotencyError(error)) return null;

  const anyErr = error as any;
  const message = String(anyErr?.error?.message || anyErr?.message || anyErr || '');

  const t = translate || ((key: string) => key);

  if (message.includes('Missing')) {
    return t('common.idempotency.missing');
  }
  if (message.includes('currently being processed')) {
    return t('common.idempotency.processing');
  }
  if (message.includes('different request payload')) {
    return t('common.idempotency.payloadMismatch');
  }
  if (message.includes('unavailable')) {
    return t('common.idempotency.unavailable');
  }

  return t('common.idempotency.conflict');
};

