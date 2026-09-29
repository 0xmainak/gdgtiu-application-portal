/** Extracts a readable error message from a failed API response ({ error } JSON or plain text). */
export async function readError(res: Response, fallback = 'Something went wrong. Please try again.') {
  const text = await res.text().catch(() => '');
  try {
    const data = JSON.parse(text);
    if (typeof data?.error === 'string' && data.error) return data.error;
  } catch {
    // not JSON
  }
  return text || fallback;
}

/** Only allow same-site relative redirects (blocks `//evil.com` and absolute URLs). */
export function safeNext(value: string | null | undefined) {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return null;
  return value;
}
