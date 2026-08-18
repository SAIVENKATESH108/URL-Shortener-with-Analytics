const API_BASE_URL = import.meta.env.VITE_API_URL || '';

export class ApiError extends Error {
  constructor(message, status, code, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('uswa_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const url = `${API_BASE_URL}${endpoint}`;

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const errorMessage = data?.error?.message || response.statusText || 'An unexpected error occurred';
      const errorCode = data?.error?.code || 'UNKNOWN_ERROR';
      const errorDetails = data?.error?.details || [];
      throw new ApiError(errorMessage, response.status, errorCode, errorDetails);
    }

    return data;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(
      err.message || 'Unable to connect to the server. Please check your internet connection.',
      500,
      'NETWORK_ERROR'
    );
  }
}

export const api = {
  // Auth
  register: (email, password) =>
    request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  login: (email, password) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  getMe: () => request('/api/auth/me'),

  // Links
  shorten: (url) =>
    request('/api/shorten', {
      method: 'POST',
      body: JSON.stringify({ url }),
    }),

  getUserLinks: () => request('/api/links'),

  getAnalytics: (shortCode) => request(`/api/analytics/${shortCode}`),
};

export default api;
