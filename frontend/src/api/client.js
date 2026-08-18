const API_BASE_URL = '/api';

export async function fetchWithAuth(url, options = {}, token = null) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${url}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    console.warn('Unauthorized request to CareBridge backend (401)');
  } else if (response.status === 403) {
    console.warn('Forbidden request to CareBridge backend (403)');
  }

  return response;
}
