import axios from 'axios';

/**
 * FastAPI returns errors in two main shapes:
 *   • HTTPException → `{ detail: "human-readable message" }`
 *   • 422 validation → `{ detail: [{ msg, loc, type, ... }, ...] }`
 *
 * For everything else (network errors, non-axios throws, opaque 5xx) we fall
 * back to the caller-supplied generic message so users still see something
 * actionable in a toast.
 */

interface FastApiErrorDetailItem {
  msg?: unknown;
  loc?: unknown;
  type?: unknown;
}

interface FastApiErrorPayload {
  detail?: string | FastApiErrorDetailItem[];
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!axios.isAxiosError(error)) return fallback;

  const data = error.response?.data as FastApiErrorPayload | undefined;
  const detail = data?.detail;

  if (typeof detail === 'string' && detail.trim().length > 0) {
    return detail;
  }

  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0];
    if (first && typeof first.msg === 'string' && first.msg.length > 0) {
      return first.msg;
    }
  }

  return fallback;
}
