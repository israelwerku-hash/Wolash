import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ShopResolutionClient } from "@/components/shop/ShopResolutionClient";
import { MobileLoadingShell } from "@/components/MobileLoadingShell";
import { getCurrentPairContext } from "@/lib/pair-state";

async function ShopContent() {
  const context = await getCurrentPairContext();
  if (!context) {
    redirect("/");
  }
  return <ShopResolutionClient data={context} />;
}

export default function ShopPage() {
  return (
    <Suspense fallback={<MobileLoadingShell label="Opening Pet Shop..." />}>
      <ShopContent />
    </Suspense>
  );
}
