"use client";

import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export async function ensureAnonymousSession(): Promise<void> {
  if (!isSupabaseConfigured()) {
    throw new Error(
      "Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env."
    );
  }

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const { error } = await supabase.auth.signInAnonymously();
    if (error) {
      throw new Error(
        error.message ||
          "Could not start guest session. Check Supabase Anonymous Sign-In settings."
      );
    }
  }
}
