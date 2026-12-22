/**
 * Persistent encrypted cookie jar for native platforms.
 *
 * Security hardening:
 *   - Stores session cookies in OS-backed encrypted storage (`expo-secure-store`)
 *     instead of plaintext `AsyncStorage`, migrating & wiping any legacy entry.
 *   - Matches requests strictly by `URL.origin === apiOrigin` (never prefix
 *     `startsWith`, which would leak cookies to `https://api.example.com.evil`).
 *   - Uses a `Map` to prevent prototype pollution from arbitrary cookie names.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const STORAGE_KEY = 'krediflo.cookies';
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

let cookies = new Map<string, string>();
let loaded = false;

function serializeCookies(): string {
  return JSON.stringify(Array.from(cookies.entries()));
}

function hydrateCookies(raw: string): void {
  const parsed: unknown = JSON.parse(raw);
  const next = new Map<string, string>();
  if (Array.isArray(parsed)) {
    for (const entry of parsed) {
      if (
        Array.isArray(entry) &&
        entry.length === 2 &&
        typeof entry[0] === 'string' &&
        typeof entry[1] === 'string' &&
        !FORBIDDEN_KEYS.has(entry[0])
      ) {
        next.set(entry[0], entry[1]);
      }
    }
  } else if (parsed && typeof parsed === 'object') {
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string' && !FORBIDDEN_KEYS.has(k)) {
        next.set(k, v);
      }
    }
  }
  cookies = next;
}

async function loadCookies(): Promise<void> {
  if (loaded) return;
  try {
    const secureRaw = await SecureStore.getItemAsync(STORAGE_KEY);
    if (secureRaw) {
      hydrateCookies(secureRaw);
    } else {
      // One-time migration from legacy plaintext AsyncStorage entry
      const legacyRaw = await AsyncStorage.getItem(STORAGE_KEY);
      if (legacyRaw) {
        hydrateCookies(legacyRaw);
        await SecureStore.setItemAsync(STORAGE_KEY, serializeCookies()).catch(() => {});
        await AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
      }
    }
  } catch {
    cookies = new Map();
  }
  loaded = true;
}

function persistCookies(): void {
  SecureStore.setItemAsync(STORAGE_KEY, serializeCookies()).catch(() => {});
}

function absorbSetCookie(headerValue: string): void {
  const parts = headerValue.split(/,(?=\s*[^;,\s=]+=[^;,]*)/);
  for (const part of parts) {
    const first = part.split(';')[0];
    const eq = first.indexOf('=');
    if (eq <= 0) continue;
    const name = first.slice(0, eq).trim();
    const value = first.slice(eq + 1).trim();
    if (!name || FORBIDDEN_KEYS.has(name)) continue;
    if (value === '' || /expires=Thu, 01 Jan 1970/i.test(part)) {
      cookies.delete(name);
    } else {
      cookies.set(name, value);
    }
  }
  persistCookies();
}

function cookieHeader(): string {
  return Array.from(cookies.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}

/** Clears persisted session cookies from encrypted and legacy stores. */
export async function clearCookies(): Promise<void> {
  cookies = new Map();
  await Promise.all([
    SecureStore.deleteItemAsync(STORAGE_KEY).catch(() => {}),
    AsyncStorage.removeItem(STORAGE_KEY).catch(() => {}),
  ]);
}

function matchesOrigin(rawUrl: string, expectedOrigin: string): boolean {
  try {
    return new URL(rawUrl).origin === expectedOrigin;
  } catch {
    return false;
  }
}

/**
 * Wraps global fetch so requests matching `apiOrigin` carry and capture the
 * session cookie. No-op on web, where the browser handles cookies.
 */
export function installCookieJar(apiOrigin: string): void {
  if (Platform.OS === 'web') return;

  let expectedOrigin: string;
  try {
    expectedOrigin = new URL(apiOrigin).origin;
  } catch {
    return;
  }

  const nativeFetch = globalThis.fetch.bind(globalThis);

  globalThis.fetch = (async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    const url =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;

    if (!matchesOrigin(url, expectedOrigin)) {
      return nativeFetch(input as RequestInfo, init);
    }

    await loadCookies();

    const headers = new Headers(
      init?.headers ??
        (typeof input === 'object' && 'headers' in input ? input.headers : undefined),
    );
    const jar = cookieHeader();
    if (jar) headers.set('Cookie', jar);

    const response = await nativeFetch(input as RequestInfo, {
      ...init,
      headers,
    });

    const setCookie = response.headers.get('set-cookie');
    if (setCookie) absorbSetCookie(setCookie);

    return response;
  }) as typeof fetch;
}
