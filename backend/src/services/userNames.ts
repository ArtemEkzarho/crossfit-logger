import { clerkClient } from '@clerk/express';

const UNKNOWN_NAME = 'Unknown';
const CACHE_TTL_MS = 10 * 60 * 1000;
// The most ids Clerk accepts in one getUserList request
const BATCH_SIZE = 100;

const cache = new Map<string, { name: string; expiresAt: number }>();

async function loadNames(userIds: string[]): Promise<void> {
  try {
    // Clerk returns only 10 users unless a limit is given
    const { data } = await clerkClient.users.getUserList({ userId: userIds, limit: BATCH_SIZE });
    const users = new Map(data.map((user) => [user.id, user]));
    const expiresAt = Date.now() + CACHE_TTL_MS;

    for (const id of userIds) {
      const user = users.get(id);
      const name =
        user?.username || [user?.firstName, user?.lastName].filter(Boolean).join(' ') || UNKNOWN_NAME;
      cache.set(id, { name, expiresAt });
    }
  } catch (error) {
    // Names are not worth failing the request; nothing is cached, so the next request retries
    console.error('Failed to load user names from Clerk:', error);
  }
}

/** Display names by user id. Users that cannot be loaded are "Unknown". */
export async function getUserNames(userIds: string[]): Promise<Map<string, string>> {
  const ids = [...new Set(userIds)];
  const now = Date.now();
  const missing = ids.filter((id) => (cache.get(id)?.expiresAt ?? 0) <= now);

  const batches: Promise<void>[] = [];
  for (let i = 0; i < missing.length; i += BATCH_SIZE) {
    batches.push(loadNames(missing.slice(i, i + BATCH_SIZE)));
  }
  await Promise.all(batches);

  return new Map(ids.map((id) => [id, cache.get(id)?.name ?? UNKNOWN_NAME]));
}

export function clearUserNameCache(): void {
  cache.clear();
}
