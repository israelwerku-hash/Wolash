import { Check } from "lucide-react";
import type { PartnerPresenceStatus } from "@/hooks/usePairPresence";

interface PartnerPresencePillProps {
  partnerName: string;
  status: PartnerPresenceStatus;
}

export function PartnerPresencePill({
  partnerName,
  status,
}: PartnerPresencePillProps) {
  if (status === "completed") {
    return (
      <div className="inline-flex items-center gap-1.5 rounded-full border border-[#CFE0D3] bg-[#EDF7EF] px-3 py-1 text-xs font-semibold text-[#2F5B3B]">
        <Check className="h-3.5 w-3.5 text-[#4F7A5B]" strokeWidth={2.6} />
        <span>{partnerName} finished</span>
      </div>
    );
  }

  if (status === "typing") {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-[#F2DCAA] bg-[#FFF6DF] px-3 py-1 text-xs font-semibold text-[#9C6609]">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#E8A838] opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-[#E8A838]" />
        </span>
        <span>{partnerName} is writing their takeaway...</span>
      </div>
    );
  }

  if (status === "reading") {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-[#CFE0D3] bg-[#F2F8F3] px-3 py-1 text-xs font-semibold text-[#3B6246]">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#4F7A5B] opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-[#4F7A5B]" />
        </span>
        <span>{partnerName} is reading with you right now...</span>
      </div>
    );
  }

  if (status === "idle") {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-[#E6DACB] bg-[#FAF4EC] px-3 py-1 text-xs font-medium text-[#645B51]">
        <span className="h-2 w-2 rounded-full bg-[#9DB8A4]" />
        <span>{partnerName} is online (hasn&apos;t opened study yet)</span>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-[#E6DACB] bg-[#FAF4EC] px-3 py-1 text-xs font-medium text-[#7A7065]">
      <span className="h-2 w-2 rounded-full bg-[#D0C4B4]" />
      <span>{partnerName} hasn&apos;t opened today&apos;s study yet</span>
    </div>
  );
}
