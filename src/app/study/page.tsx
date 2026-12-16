import { Suspense } from "react";
import { redirect } from "next/navigation";
import { StudyClient } from "@/components/study/StudyClient";
import { MobileLoadingShell } from "@/components/MobileLoadingShell";
import { getCurrentPairContext } from "@/lib/pair-state";

async function StudyContent() {
  const context = await getCurrentPairContext();
  if (!context) {
    redirect("/");
  }
  return <StudyClient data={context} />;
}

export default function StudyPage() {
  return (
    <Suspense fallback={<MobileLoadingShell label="Opening today's reading..." />}>
      <StudyContent />
    </Suspense>
  );
}
