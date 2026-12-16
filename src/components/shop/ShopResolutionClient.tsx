"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Coins,
  Crown,
  Drama,
  Lock,
  Sparkles,
} from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import { ChristmasHatIcon } from "@/components/pet/ChristmasHatIcon";
import { PetAvatar } from "@/components/pet/PetAvatar";
import { ProWaitlistModal } from "@/components/ProWaitlistModal";
import type { PairContextData } from "@/lib/pair-state";
import { PRESET_FORFEITS } from "@/lib/game-rules";
import {
  acknowledgeForfeitAction,
  issueForfeitAction,
} from "@/actions/resolution";
import { buyOrEquipItemAction } from "@/actions/shop";
import { joinProWaitlistAction } from "@/actions/waitlist";
import { trackEvent } from "@/lib/analytics";

export function ShopResolutionClient({ data }: { data: PairContextData }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selectedForfeit, setSelectedForfeit] = useState<string>(
    PRESET_FORFEITS[0]
  );
  const [forfeitBusy, setForfeitBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [proModal, setProModal] = useState<{ open: boolean; itemName?: string }>({
    open: false,
  });

  // Inline waitlist state
  const [waitlistOpen, setWaitlistOpen] = useState(false);
  const [waitlistEmailInput, setWaitlistEmailInput] = useState(
    data.userEmail ?? ""
  );
  const [waitlistBusy, setWaitlistBusy] = useState(false);
  const [waitlistError, setWaitlistError] = useState<string | null>(null);
  const [confirmedWaitlistEmail, setConfirmedWaitlistEmail] = useState<
    string | null
  >(data.proWaitlistEmail);

  const effectiveWaitlistEmail =
    confirmedWaitlistEmail ?? data.proWaitlistEmail;

  async function handleIssueForfeit() {
    setError(null);
    setForfeitBusy(true);
    const res = await issueForfeitAction({
      pairId: data.pair.id,
      promptText: selectedForfeit,
    });
    setForfeitBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.refresh();
  }

  async function handleAckForfeit() {
    if (!data.activeForfeit) return;
    setError(null);
    setForfeitBusy(true);
    const res = await acknowledgeForfeitAction(data.activeForfeit.id);
    setForfeitBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.refresh();
  }

  async function handleShopItemClick(item: PairContextData["shopItems"][number]) {
    if (item.isPro) {
      trackEvent("pro_clicked", {
        item_id: item.id,
        item_name: item.name,
        pet_level: data.pair.petLevel,
      });
      setProModal({ open: true, itemName: item.name });
      return;
    }

    setError(null);
    setBusyId(item.id);
    const res = await buyOrEquipItemAction({
      pairId: data.pair.id,
      itemId: item.id,
    });
    setBusyId(null);

    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.refresh();
  }

  async function handleInlineWaitlistSubmit(e: React.FormEvent) {
    e.preventDefault();
    setWaitlistError(null);
    setWaitlistBusy(true);

    const res = await joinProWaitlistAction({
      email: waitlistEmailInput,
      pairId: data.pair.id,
    });
    setWaitlistBusy(false);

    if (!res.ok) {
      setWaitlistError(res.error);
      return;
    }

    trackEvent("pro_waitlist_joined", {
      source: "shop_banner",
      pair_id: data.pair.id,
    });
    setConfirmedWaitlistEmail(res.email);
    setWaitlistOpen(false);
    router.refresh();
  }

  const hats = data.shopItems.filter((i) => i.category === "HAT");
  const backgrounds = data.shopItems.filter((i) => i.category === "BACKGROUND");

  return (
    <>
      <main className="flex flex-1 flex-col gap-5 px-5 pt-6 pb-8">
        {/* Header with coin balance */}
        <header className="flex items-center justify-between">
          <div>
            <h1 className="font-serif text-2xl font-semibold text-[#252320]">
              Rewards &amp; Pet Shop
            </h1>
            <p className="text-xs text-[#7A7065]">
              Level {data.pair.petLevel} • Customize {data.pair.petName} together
            </p>
          </div>
          <div className="flex items-center gap-1.5 rounded-full bg-[#FFF6DF] px-3.5 py-1.5 text-sm font-bold text-[#9C6609] border border-[#F2DCAA]">
            <Coins className="h-4 w-4 text-[#E8A838]" />
            <span>{data.pair.coins}</span>
          </div>
        </header>

        {/* Live pet preview */}
        <div className="flex items-center gap-4 rounded-3xl border border-[#E6DACB] bg-white p-3.5 shadow-2xs">
          <PetAvatar
            species={data.pair.petSpecies}
            mood={data.mood}
            hatKey={data.equippedHatKey}
            bgKey={data.equippedBgKey}
            size="sm"
          />
          <div className="flex-1 text-xs">
            <p className="font-bold text-sm text-[#252320]">
              {data.pair.petName}&apos;s Current Look
            </p>
            <p className="mt-0.5 text-[#645B51]">
              Complete today&apos;s 3-min study together to earn +50 coins and
              level up!
            </p>
          </div>
        </div>

        {/* Daily Resolution / Dramatic Mode Forfeit Section */}
        <section id="resolution">
          {data.canPickForfeit && (
            <div className="rounded-3xl border border-[#F0C3B8] bg-[#FFF2EE] p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Drama className="h-5 w-5 text-[#D96B52]" />
                <h2 className="font-serif text-lg font-semibold text-[#8A301C]">
                  Dramatic Mode: Pick a Playful Forfeit
                </h2>
              </div>
              <p className="text-xs text-[#7B483B]">
                You showed up yesterday while {data.partner?.displayName} missed.
                Pick one lighthearted forfeit for them:
              </p>

              <div className="space-y-2">
                {PRESET_FORFEITS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => setSelectedForfeit(prompt)}
                    className={`w-full rounded-2xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                      selectedForfeit === prompt
                        ? "border-[#D96B52] bg-white text-[#252320] shadow-2xs"
                        : "border-[#E9C9C0] bg-white/60 text-[#645B51]"
                    }`}
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleIssueForfeit}
                disabled={forfeitBusy}
                className="w-full rounded-2xl bg-[#D96B52] py-3 text-xs font-bold text-white shadow-xs hover:bg-[#C35840] disabled:opacity-60"
              >
                {forfeitBusy
                  ? "Sending..."
                  : `Send Forfeit to ${data.partner?.displayName}`}
              </button>
            </div>
          )}

          {data.activeForfeit && (
            <div className="rounded-3xl border border-[#F0C3B8] bg-[#FFF2EE] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#9A3A24]">
                Yesterday&apos;s Playful Forfeit
              </p>
              <p className="mt-1 font-serif text-base font-semibold text-[#252320]">
                “{data.activeForfeit.promptText}”
              </p>
              {data.activeForfeit.acknowledged ? (
                <p className="mt-1.5 text-xs font-medium text-[#4F7A5B]">
                  Accepted ✅ — {data.pair.petName} forgave everyone!
                </p>
              ) : data.activeForfeit.owedByUserId === data.userId ? (
                <button
                  type="button"
                  onClick={handleAckForfeit}
                  disabled={forfeitBusy}
                  className="mt-3 w-full rounded-2xl bg-[#D96B52] py-2.5 text-xs font-bold text-white"
                >
                  {forfeitBusy ? "Confirming..." : "Got it — I'll do it!"}
                </button>
              ) : (
                <p className="mt-1.5 text-xs text-[#7B483B]">
                  Waiting for {data.partner?.displayName} to accept.
                </p>
              )}
            </div>
          )}

          {!data.canPickForfeit && !data.activeForfeit && data.myCompletedToday && (
            <div className="rounded-2xl border border-[#CBE0D0] bg-[#EDF7EF] p-3.5 flex items-center gap-2.5 text-xs text-[#2F5B3B]">
              <Sparkles className="h-4 w-4 shrink-0 text-[#4F7A5B]" />
              <span>
                {data.partnerCompletedToday || data.pair.isSoloPreview
                  ? `Daily goal reached! ${data.pair.petName} is happy at Level ${data.pair.petLevel}.`
                  : `You're done for today! Waiting on ${data.partner?.displayName} for the +50 bonus coins.`}
              </span>
            </div>
          )}
        </section>

        {error && (
          <p className="rounded-2xl bg-[#D96B52]/10 px-4 py-2.5 text-xs font-semibold text-[#B84A32]">
            {error}
          </p>
        )}

        {/* Hats Section */}
        <ShopSection
          title="Hats & Accessories"
          items={hats}
          equippedId={data.pair.activeHatId}
          coins={data.pair.coins}
          busyId={busyId}
          onSelect={handleShopItemClick}
        />

        {/* Backgrounds Section */}
        <ShopSection
          title="Habitat Backgrounds"
          items={backgrounds}
          equippedId={data.pair.activeBgId}
          coins={data.pair.coins}
          busyId={busyId}
          onSelect={handleShopItemClick}
        />

        {/* Selah Duo Pro Card with Inline Working Waitlist Capture */}
        <section className="rounded-3xl border border-[#F2DCAA] bg-gradient-to-r from-[#FFF6DF] to-[#FDEBC3] p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#9C6609]">
                <Crown className="h-3.5 w-3.5" />
                Selah Duo Pro
              </span>
              <p className="mt-0.5 font-serif text-base font-semibold text-[#252320]">
                Unlock all rare items • $9.99/mo for both
              </p>
            </div>

            {!effectiveWaitlistEmail && !waitlistOpen && (
              <button
                type="button"
                onClick={() => {
                  trackEvent("pro_clicked", { source: "shop_banner" });
                  setWaitlistOpen(true);
                  setWaitlistError(null);
                }}
                className="shrink-0 rounded-xl bg-[#252320] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#3A3631]"
              >
                Join Waitlist
              </button>
            )}
          </div>

          {effectiveWaitlistEmail && (
            <div className="rounded-2xl border border-[#CBE0D0] bg-[#EDF7EF] px-3.5 py-2.5 text-xs text-[#2F5B3B] flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#4F7A5B]" />
              <span>
                You&apos;re on the Selah Duo Pro waitlist! ✓ (
                <strong>{effectiveWaitlistEmail}</strong>)
              </span>
            </div>
          )}

          {!effectiveWaitlistEmail && waitlistOpen && (
            <form
              onSubmit={handleInlineWaitlistSubmit}
              className="rounded-2xl border border-[#ECD6A2] bg-white/90 p-3 space-y-2.5"
            >
              <label
                htmlFor="shop-waitlist-email"
                className="block text-[11px] font-semibold uppercase tracking-wide text-[#7A7065]"
              >
                Get notified when Pro opens ($9.99/mo for both)
              </label>
              <div className="flex gap-2">
                <input
                  id="shop-waitlist-email"
                  type="email"
                  required
                  autoFocus
                  value={waitlistEmailInput}
                  onChange={(e) => setWaitlistEmailInput(e.target.value)}
                  placeholder="you@example.com"
                  className="min-w-0 flex-1 rounded-xl border border-[#DFD3C3] bg-[#FDF8F2] px-3 py-2 text-xs text-[#252320] outline-none focus:border-[#4F7A5B] focus:ring-2 focus:ring-[#4F7A5B]/20"
                />
                <button
                  type="submit"
                  disabled={waitlistBusy}
                  className="shrink-0 rounded-xl bg-[#4F7A5B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#43694D] disabled:opacity-60"
                >
                  {waitlistBusy ? "Saving..." : "Submit"}
                </button>
              </div>
              {waitlistError && (
                <p
                  role="alert"
                  className="text-[11px] font-medium text-[#B84A32]"
                >
                  {waitlistError}
                </p>
              )}
            </form>
          )}
        </section>
      </main>

      <ProWaitlistModal
        open={proModal.open}
        itemName={proModal.itemName}
        pairId={data.pair.id}
        defaultEmail={data.userEmail}
        waitlistEmail={effectiveWaitlistEmail}
        onWaitlistSuccess={(email) => setConfirmedWaitlistEmail(email)}
        onClose={() => setProModal({ open: false })}
      />

      <BottomNav studyBadge={!data.myCompletedToday} />
    </>
  );
}

function ShopSection({
  title,
  items,
  equippedId,
  coins,
  busyId,
  onSelect,
}: {
  title: string;
  items: PairContextData["shopItems"];
  equippedId: string | null;
  coins: number;
  busyId: string | null;
  onSelect: (item: PairContextData["shopItems"][number]) => void;
}) {
  return (
    <section className="space-y-2.5">
      <h2 className="text-xs font-bold uppercase tracking-wider text-[#7A7065]">
        {title}
      </h2>
      <div className="grid grid-cols-2 gap-3">
        {items.map((item) => {
          const isEquipped = equippedId === item.id;
          const canAfford = coins >= item.costCoins;
          const isBusy = busyId === item.id;
          const isChristmasHat =
            item.assetKey === "crown" || item.id === "pro-crown";

          return (
            <button
              key={item.id}
              type="button"
              disabled={isBusy}
              onClick={() => onSelect(item)}
              className={`flex flex-col justify-between rounded-2xl border p-3.5 text-left transition ${
                item.isPro
                  ? "border-[#F2DCAA] bg-[#FFFBF0] hover:bg-[#FFF6DF]"
                  : isEquipped
                  ? "border-[#4F7A5B] bg-[#F2F8F3]"
                  : "border-[#E6DACB] bg-white hover:bg-[#FAF6F0]"
              }`}
            >
              <div className="w-full">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-[#252320]">
                    {item.name}
                  </span>
                  {item.isPro ? (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-[#B4780E]" />
                  ) : isEquipped ? (
                    <Check className="h-4 w-4 shrink-0 text-[#4F7A5B]" />
                  ) : null}
                </div>

                {isChristmasHat && (
                  <div className="mt-2.5 flex items-center justify-center rounded-xl bg-[#FDF8F2] py-2 border border-[#F2E6D5]">
                    <ChristmasHatIcon className="h-11 w-12" />
                  </div>
                )}
              </div>

              <div className="mt-3">
                {item.isPro ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF2D6] px-2.5 py-0.5 text-[11px] font-bold text-[#9C6609]">
                    <Crown className="h-3 w-3" />
                    Pro • $9.99/mo
                  </span>
                ) : item.owned ? (
                  <span className="text-[11px] font-semibold text-[#4F7A5B]">
                    {isBusy
                      ? "Updating..."
                      : isEquipped
                      ? "Equipped (Tap to remove)"
                      : "Owned • Tap to equip"}
                  </span>
                ) : (
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                      canAfford ? "text-[#9C6609]" : "text-[#9B9084]"
                    }`}
                  >
                    <Coins className="h-3 w-3" />
                    {isBusy ? "Unlocking..." : `${item.costCoins} coins`}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
