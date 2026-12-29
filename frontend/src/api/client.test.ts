import { afterEach, describe, expect, it, vi } from 'vitest'
import { getExerciseAnalytics, updateWeightEntry } from './exercises'
import { deleteWodResult } from './wods'

const mockFetch = (status: number, body: string) => {
  const fetch = vi.fn(async () => new Response(body, { status }))
  vi.stubGlobal('fetch', fetch)
  return fetch
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('API requests', () => {
  it('send the token and return the parsed response', async () => {
    const fetch = mockFetch(200, '[{"name":"Back Squat"}]')

    expect(await getExerciseAnalytics('Back Squat', 'token')).toEqual([{ name: 'Back Squat' }])
    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/exercises\/analytics\/Back%20Squat$/),
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer token' }),
      })
    )
  })

  it('send the body as JSON', async () => {
    const fetch = mockFetch(200, '{}')

    await updateWeightEntry('Back Squat', '1', { weight: 80, notes: null }, 'token')

    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/exercises\/Back%20Squat\/entries\/1$/),
      expect.objectContaining({
        method: 'PUT',
        body: '{"weight":80,"notes":null}',
        headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
      })
    )
  })

  it('throw the error message of the server', async () => {
    mockFetch(404, '{"error":"Result not found"}')

    await expect(deleteWodResult('1', '2', 'token')).rejects.toThrow('Result not found')
  })

  it('throw a general message when the response is not JSON', async () => {
    mockFetch(502, '<html>Bad gateway</html>')

    await expect(deleteWodResult('1', '2', 'token')).rejects.toThrow('Request failed')
  })
})
