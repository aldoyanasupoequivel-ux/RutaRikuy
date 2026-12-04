import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

const API_URL_KEY = 'rutarikuy.apiUrl';
const EMULATOR_API_URL = 'http://10.0.2.2:3000';

function inferApiUrl() {
  const hostUri = Constants.expoConfig?.hostUri;
  const cleaned = hostUri?.replace(/^https?:\/\//, '').replace(/^exp:\/\//, '');
  const host = cleaned?.split(':')[0]?.trim();

  if (host && host !== 'localhost' && host !== '127.0.0.1' && host !== '0.0.0.0') {
    return `http://${host}:3000`;
  }

  return Platform.OS === 'android' ? EMULATOR_API_URL : 'http://localhost:3000';
}

const detectedApiUrl = inferApiUrl();
const envApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

const DEFAULT_API_URL = envApiUrl && envApiUrl !== EMULATOR_API_URL ? envApiUrl : detectedApiUrl;

let currentApiUrl = DEFAULT_API_URL;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

export function getDetectedApiUrl() {
  return detectedApiUrl;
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
      const normalized = normalizeApiUrl(stored);
      const isOldEmulatorDefault = normalized === EMULATOR_API_URL;
      const hasDifferentDetectedUrl = detectedApiUrl !== EMULATOR_API_URL;

      currentApiUrl = isOldEmulatorDefault && hasDifferentDetectedUrl ? detectedApiUrl : normalized;

      if (currentApiUrl !== normalized) {
        await SecureStore.setItemAsync(API_URL_KEY, currentApiUrl);
      }
    } else {
      currentApiUrl = DEFAULT_API_URL;
    }

    notify();
  } catch {
    currentApiUrl = DEFAULT_API_URL;
    notify();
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
