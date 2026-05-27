import axios from 'axios';

declare global {
  interface Window {
    Clerk?: {
      session?: {
        getToken: (options?: { template?: string }) => Promise<string | null>;
        reload: () => Promise<void>;
      };
    };
  }
}

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  headers: {
    'Content-Type': 'application/json',
    // Required when API_URL points to ngrok — bypasses the ngrok browser warning
    // page which otherwise intercepts requests and returns HTML with no CORS headers.
    'ngrok-skip-browser-warning': '1',
  },
});

async function getClerkToken(): Promise<string | null> {
  if (typeof window === 'undefined') return null;

  // Wait for Clerk to be ready — max 3 seconds
  let attempts = 0;
  while (!window.Clerk?.session && attempts < 30) {
    await new Promise((r) => setTimeout(r, 100));
    attempts++;
  }

  try {
    return (
      (await window.Clerk?.session?.getToken({ template: 'qorobi-auth' })) ??
      null
    );
  } catch {
    return null;
  }
}

api.interceptors.request.use(async (config) => {
  const token = await getClerkToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let isRedirecting = false;

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      typeof window !== 'undefined' &&
      !isRedirecting &&
      !window.location.pathname.startsWith('/sign-in')
    ) {
      isRedirecting = true;
      window.location.href = '/sign-in';
    }
    return Promise.reject(error);
  },
);

export default api;
