let cachedCsrfToken = null;

export function setCsrfToken(token) {
  if (token) cachedCsrfToken = token;
}

export async function ensureCsrfToken(force = false) {
  if (cachedCsrfToken && !force) return cachedCsrfToken;
  const res = await fetch('/api/auth/csrf-token', {
    method: 'GET',
    credentials: 'include'
  });
  if (!res.ok) {
    throw new Error('Failed to initialize security CSRF token');
  }
  const data = await res.json();
  cachedCsrfToken = data.csrfToken;
  return cachedCsrfToken;
}

export async function apiRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {})
  };

  const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(method);
  if (isMutation) {
    const token = await ensureCsrfToken();
    headers['X-CSRF-Token'] = token;
  }

  let response = await fetch(path, {
    ...options,
    method,
    headers,
    credentials: 'include',
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  // If CSRF token rotated/expired, refresh once and retry safely
  if (isMutation && response.status === 403) {
    const cloneData = await response.clone().json().catch(() => ({}));
    if (String(cloneData.error || '').includes('CSRF')) {
      const freshToken = await ensureCsrfToken(true);
      headers['X-CSRF-Token'] = freshToken;
      response = await fetch(path, {
        ...options,
        method,
        headers,
        credentials: 'include',
        body: options.body ? JSON.stringify(options.body) : undefined
      });
    }
  }

  const data = await response.json().catch(() => ({}));
  if (data.csrfToken) {
    setCsrfToken(data.csrfToken);
  }

  if (!response.ok) {
    const message = data.details?.[0]?.message
      ? `${data.error}: ${data.details[0].message}`
      : data.error || `HTTP ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    err.details = data.details;
    throw err;
  }

  return data;
}
