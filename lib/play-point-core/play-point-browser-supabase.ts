"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let browserClient: SupabaseClient | null = null;
type AuthStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
};
let nativeAuthStorage: AuthStorage | undefined;

// Called by the native shell before the first client is created.
export function configurePlayPointAuthStorage(storage: AuthStorage) {
  if (browserClient) throw new Error("Configure auth storage before creating the client.");
  nativeAuthStorage = storage;
}

const PLAY_POINT_SUPABASE_URL = "https://qdsyxcjmrsxetjxeuojk.supabase.co";
const PLAY_POINT_SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_o6WbUPUMH1ZVWxb20wYfgQ_v6MKR5Rs";

export function getPlayPointBrowserSupabaseClient(): SupabaseClient {
  if (browserClient) return browserClient;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? PLAY_POINT_SUPABASE_URL;
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? PLAY_POINT_SUPABASE_PUBLISHABLE_KEY;

  browserClient = createClient(url, publishableKey, {
    auth: {
      autoRefreshToken: true,
      detectSessionInUrl: true,
      persistSession: true,
      ...(nativeAuthStorage ? { storage: nativeAuthStorage } : {}),
    },
  });

  return browserClient;
}
