export function MobileLoadingShell({ label = "Loading your duo..." }: { label?: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
      <div className="h-12 w-12 animate-pulse rounded-full bg-[#E6DACB]" />
      <p className="mt-3 text-sm font-medium text-[#7A7065]">{label}</p>
    </div>
  );
}
