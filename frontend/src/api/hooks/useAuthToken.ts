import { useAuth } from '@clerk/react'

/** Returns a function that resolves to the session token, or throws when signed out */
export function useAuthToken(): () => Promise<string> {
  const { getToken } = useAuth()

  return async () => {
    const token = await getToken()
    if (!token) throw new Error('Not authenticated')
    return token
  }
}
