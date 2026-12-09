import type { PersistedAppState } from './storage';

const CLIENT_ID_KEY = 'cmpe-quiz:gdrive-client-id';
const TOKEN_KEY = 'cmpe-quiz:gdrive-token';
const LINKED_KEY = 'cmpe-quiz:gdrive-linked';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const FILE_NAME = 'cmpe-quiz-state.json';

interface TokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (cfg: {
            client_id: string;
            scope: string;
            callback: (resp: TokenResponse) => void;
            error_callback?: (err: { type?: string; message?: string }) => void;
          }) => { requestAccessToken: (opts?: { prompt?: string }) => void };
        };
      };
    };
  }
}

let gisLoadPromise: Promise<void> | null = null;
let cachedToken: { token: string; expiresAt: number } | null = loadStoredToken();
let cachedFileId: string | null = null;

function loadStoredToken(): { token: string; expiresAt: number } | null {
  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { token?: string; expiresAt?: number };
    if (typeof parsed.token === 'string' && typeof parsed.expiresAt === 'number') {
      return { token: parsed.token, expiresAt: parsed.expiresAt };
    }
  } catch {
    // ignore
  }
  return null;
}

function saveStoredToken(entry: { token: string; expiresAt: number } | null): void {
  try {
    if (entry) localStorage.setItem(TOKEN_KEY, JSON.stringify(entry));
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore
  }
}

export function isDriveLinked(): boolean {
  try {
    return localStorage.getItem(LINKED_KEY) === '1';
  } catch {
    return false;
  }
}

function setDriveLinked(linked: boolean): void {
  try {
    if (linked) localStorage.setItem(LINKED_KEY, '1');
    else localStorage.removeItem(LINKED_KEY);
  } catch {
    // ignore
  }
}

export function getStoredClientId(configClientId?: string): string {
  try {
    const custom = localStorage.getItem(CLIENT_ID_KEY)?.trim();
    if (custom) return custom;
  } catch {
    // ignore
  }
  return configClientId?.trim() || '';
}

export function setStoredClientId(clientId: string): void {
  try {
    const v = clientId.trim();
    if (v) localStorage.setItem(CLIENT_ID_KEY, v);
    else localStorage.removeItem(CLIENT_ID_KEY);
  } catch {
    // ignore
  }
}

function loadGisScript(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (gisLoadPromise) return gisLoadPromise;
  gisLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisLoadPromise = null;
      reject(new Error('Failed to load Google Identity Services'));
    };
    document.head.appendChild(script);
  });
  return gisLoadPromise;
}

export function getActiveDriveToken(): string | null {
  if (!cachedToken) cachedToken = loadStoredToken();
  if (cachedToken && Date.now() < cachedToken.expiresAt - 30_000) {
    return cachedToken.token;
  }
  return null;
}

export function clearDriveToken(unlink = true): void {
  cachedToken = null;
  cachedFileId = null;
  saveStoredToken(null);
  if (unlink) setDriveLinked(false);
}

export async function requestDriveToken(clientId: string, interactive = true): Promise<string> {
  const existing = getActiveDriveToken();
  if (existing) return existing;
  if (!clientId) throw new Error('Google OAuth Client ID is not configured');

  await loadGisScript();
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) throw new Error('Google OAuth2 client unavailable');

  return new Promise((resolve, reject) => {
    const tc = oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_SCOPE,
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(new Error(resp.error || 'Drive authorization failed'));
          return;
        }
        const ttl = (resp.expires_in ?? 3600) * 1000;
        cachedToken = { token: resp.access_token, expiresAt: Date.now() + ttl };
        saveStoredToken(cachedToken);
        setDriveLinked(true);
        resolve(resp.access_token);
      },
      error_callback: (err) => {
        reject(new Error(err.message || err.type || 'Google sign-in popup closed or blocked'));
      },
    });
    tc.requestAccessToken({ prompt: interactive ? 'consent' : '' });
  });
}

async function readDriveError(res: Response, action: string): Promise<Error> {
  if (res.status === 401 || res.status === 403) {
    clearDriveToken(false);
  }
  try {
    const data = (await res.json()) as { error?: { message?: string } };
    const detail = data.error?.message;
    if (detail) return new Error(`Drive ${action} failed (${res.status}): ${detail}`);
  } catch {
    // ignore non-JSON body
  }
  return new Error(`Drive ${action} failed (${res.status})`);
}

async function findStateFileId(token: string): Promise<string | null> {
  if (cachedFileId) return cachedFileId;
  const url =
    'https://www.googleapis.com/drive/v3/files?' +
    new URLSearchParams({
      spaces: 'appDataFolder',
      q: `name='${FILE_NAME}' and trashed=false`,
      fields: 'files(id,name)',
      pageSize: '1',
    });
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw await readDriveError(res, 'list');
  const data = (await res.json()) as { files?: { id: string }[] };
  const id = data.files?.[0]?.id ?? null;
  cachedFileId = id;
  return id;
}

export async function loadFromDrive(token: string): Promise<PersistedAppState | null> {
  const fileId = await findStateFileId(token);
  if (!fileId) return null;
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await readDriveError(res, 'download');
  return (await res.json()) as PersistedAppState;
}

export async function saveToDrive(token: string, state: PersistedAppState): Promise<void> {
  const fileId = await findStateFileId(token);
  const body = JSON.stringify(state);
  if (fileId) {
    const res = await fetch(
      `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body,
      },
    );
    if (!res.ok) {
      cachedFileId = null;
      throw await readDriveError(res, 'update');
    }
    return;
  }

  const boundary = 'cmpequizboundary';
  const meta = JSON.stringify({ name: FILE_NAME, parents: ['appDataFolder'] });
  const multipart =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n` +
    `--${boundary}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${boundary}--`;
  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipart,
    },
  );
  if (!res.ok) throw await readDriveError(res, 'create');
  const created = (await res.json()) as { id?: string };
  cachedFileId = created.id ?? null;
}
