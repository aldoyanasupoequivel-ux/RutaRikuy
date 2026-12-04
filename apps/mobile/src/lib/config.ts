import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';

const API_URL_KEY = 'rutarikuy.apiUrl';
const DEFAULT_API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:3000';

let currentApiUrl = DEFAULT_API_URL;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

export function normalizeApiUrl(value: string) {
  const trimmed = value.trim().replace(/\/+$/, '');
  if (!trimmed) return DEFAULT_API_URL;
  return /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
}

export function getApiUrl() {
  return currentApiUrl;
}

export async function loadApiUrl() {
  try {
    const stored = await SecureStore.getItemAsync(API_URL_KEY);
    if (stored) {
      currentApiUrl = normalizeApiUrl(stored);
      notify();
    }
  } catch {
    currentApiUrl = DEFAULT_API_URL;
  }
}

export async function saveApiUrl(value: string) {
  const normalized = normalizeApiUrl(value);
  currentApiUrl = normalized;
  notify();
  await SecureStore.setItemAsync(API_URL_KEY, normalized);
  return normalized;
}

export function useApiUrl() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getApiUrl,
    getApiUrl,
  );
}
