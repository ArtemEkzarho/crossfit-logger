// In development requests go through the Vite proxy
const API_URL = import.meta.env.DEV ? '' : import.meta.env.VITE_API_URL || ''

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
}

/** Calls the API and returns the parsed response; throws the server's error message */
export async function request<T>(
  path: string,
  token: string,
  { method = 'GET', body }: RequestOptions = {}
): Promise<T> {
  const response = await fetch(`${API_URL}/api${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  if (!response.ok) {
    const error = await response.json().catch(() => null)
    throw new Error(error?.error || 'Request failed')
  }

  return response.json()
}
