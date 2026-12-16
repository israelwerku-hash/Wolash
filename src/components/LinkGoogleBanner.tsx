"use client";

import { useState } from "react";
import { ShieldCheck, X } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export function LinkGoogleBanner() {
  const [dismissed, setDismissed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (dismissed) return null;

  async function handleLinkGoogle() {
    if (!isSupabaseConfigured()) {
      setError("Configure Supabase env vars to enable Google linking.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const supabase = createClient();
      const { error: linkError } = await supabase.auth.linkIdentity({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/home`,
        },
      });
      if (linkError) {
        setError(linkError.message);
        setLoading(false);
      }
    } catch {
      setError("Could not start Google linking. Try again.");
      setLoading(false);
    }
  }

  return (
    <div className="rounded-3xl border border-[#DCE6DE] bg-[#F2F8F3] p-4 text-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#4F7A5B]" />
          <div>
            <p className="font-semibold text-[#252320]">
              Save your pet &amp; streak forever
            </p>
            <p className="mt-0.5 text-xs text-[#645B51]">
              You joined in 1 tap as a guest. Link Google so you never lose your
              shared pet if you clear your browser.
            </p>
            {error && (
              <p className="mt-1.5 text-xs font-medium text-[#D96B52]">{error}</p>
            )}
            <button
              type="button"
              onClick={handleLinkGoogle}
              disabled={loading}
              className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-[#252320] shadow-xs ring-1 ring-[#D7E2D9] hover:bg-[#FAFDFB] disabled:opacity-60"
            >
              {loading ? "Connecting..." : "Link Google Account"}
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss save account prompt"
          className="rounded-lg p-1 text-[#7A7065] hover:bg-white/70"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
