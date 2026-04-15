import { Session } from '../types/session';

const BASE_URL = process.env.EXPO_PUBLIC_NOCODB_URL ?? '';
const TOKEN = process.env.EXPO_PUBLIC_NOCODB_TOKEN ?? '';

const headers = {
  'xc-token': TOKEN,
  'Content-Type': 'application/json',
};

export async function getSessions(limit = 100): Promise<Session[]> {
  const res = await fetch(`${BASE_URL}?limit=${limit}&sort=-Date`, { headers });
  if (!res.ok) throw new Error(`Failed to fetch sessions: ${res.status}`);
  const data = await res.json();
  return data.list ?? [];
}

export async function createSession(session: Omit<Session, 'id'>): Promise<Session> {
  const res = await fetch(BASE_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify(session),
  });
  if (!res.ok) throw new Error(`Failed to create session: ${res.status}`);
  return res.json();
}

export async function updateSession(id: number, fields: Partial<Session>): Promise<Session> {
  const res = await fetch(`${BASE_URL}/${id}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(fields),
  });
  if (!res.ok) throw new Error(`Failed to update session: ${res.status}`);
  return res.json();
}
