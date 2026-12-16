import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PetHomeClient } from "@/components/home/PetHomeClient";
import { MobileLoadingShell } from "@/components/MobileLoadingShell";
import { getCurrentPairContext } from "@/lib/pair-state";

interface HomePageProps {
  searchParams: Promise<{ joined?: string }>;
}

async function PetHomeContent({
  searchParams,
}: {
  searchParams: Promise<{ joined?: string }>;
}) {
  const [context, params] = await Promise.all([
    getCurrentPairContext(),
    searchParams,
  ]);
  if (!context) {
    redirect("/");
  }
  return (
    <PetHomeClient
      data={context}
      justJoined={params.joined === "1"}
    />
  );
}

export default function HomePage({ searchParams }: HomePageProps) {
  return (
    <Suspense fallback={<MobileLoadingShell label="Checking on your pet..." />}>
      <PetHomeContent searchParams={searchParams} />
    </Suspense>
  );
}
