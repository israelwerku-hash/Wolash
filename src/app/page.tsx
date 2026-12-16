import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { OnboardingClient } from "@/components/onboarding/OnboardingClient";
import { MobileLoadingShell } from "@/components/MobileLoadingShell";
import { getInvitePreview } from "@/actions/onboarding";
import { extractInviteCode } from "@/lib/game-rules";
import { getCurrentPairContext } from "@/lib/pair-state";

interface LandingPageProps {
  searchParams: Promise<{ invite?: string }>;
}

async function LandingContent({
  searchParams,
}: {
  searchParams: Promise<{ invite?: string }>;
}) {
  await io();
  const params = await searchParams;
  const rawInvite = params.invite ? extractInviteCode(params.invite) : "";

  const existingPair = await getCurrentPairContext().catch(() => null);

  if (rawInvite) {
    const invitePreview = await getInvitePreview(
      rawInvite,
      existingPair?.userId ?? null
    ).catch(() => null);
    return (
      <OnboardingClient
        key={rawInvite}
        invitePreview={invitePreview}
        invalidInviteCode={invitePreview ? null : rawInvite}
        alreadyPaired={Boolean(existingPair)}
      />
    );
  }

  // Returning users go straight to Shared Pet Home
  if (existingPair) {
    redirect("/home");
  }

  return (
    <OnboardingClient
      key="root"
      invitePreview={null}
      invalidInviteCode={null}
      alreadyPaired={false}
    />
  );
}

export default function LandingPage({ searchParams }: LandingPageProps) {
  return (
    <Suspense fallback={<MobileLoadingShell label="Waking up your pet..." />}>
      <LandingContent searchParams={searchParams} />
    </Suspense>
  );
}
