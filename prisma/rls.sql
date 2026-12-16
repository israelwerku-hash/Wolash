-- ============================================================================
-- Selah Duo (Bible Pet Duo) - Supabase Postgres Row Level Security (RLS)
-- Run this in the Supabase SQL Editor after pushing the Prisma schema.
-- Note: Prisma server-side queries use the database owner/service connection,
-- while Supabase client/Realtime queries use the authenticated user's JWT.
-- ============================================================================

-- Helper: Check if the current authenticated user belongs to a given pair
CREATE OR REPLACE FUNCTION public.is_pair_member(target_pair_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public."PairMember" pm
    WHERE pm."pairId" = target_pair_id
      AND pm."userId" = auth.uid()
  );
$$;

-- Helper: Check if the current user has already submitted a check-in for (pair, studyDate)
CREATE OR REPLACE FUNCTION public.has_completed_study_date(target_pair_id uuid, target_study_date text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public."CheckIn" ci
    WHERE ci."pairId" = target_pair_id
      AND ci."userId" = auth.uid()
      AND ci."studyDate" = target_study_date
  );
$$;

-- Enable RLS on all tables
ALTER TABLE public."Profile" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Pair" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."PairMember" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."DailyReading" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."CheckIn" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Forfeit" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ShopItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."PairInventory" ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- Profile: read own profile or partner's profile in the same pair; update own
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "profile_select_self_or_partner" ON public."Profile";
CREATE POLICY "profile_select_self_or_partner"
ON public."Profile"
FOR SELECT
TO authenticated
USING (
  id = auth.uid()
  OR EXISTS (
    SELECT 1
    FROM public."PairMember" mine
    JOIN public."PairMember" theirs ON theirs."pairId" = mine."pairId"
    WHERE mine."userId" = auth.uid()
      AND theirs."userId" = "Profile".id
  )
);

DROP POLICY IF EXISTS "profile_insert_self" ON public."Profile";
CREATE POLICY "profile_insert_self"
ON public."Profile"
FOR INSERT
TO authenticated
WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS "profile_update_self" ON public."Profile";
CREATE POLICY "profile_update_self"
ON public."Profile"
FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- ----------------------------------------------------------------------------
-- Pair: members can view & update their own pair
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "pair_select_member" ON public."Pair";
CREATE POLICY "pair_select_member"
ON public."Pair"
FOR SELECT
TO authenticated
USING (public.is_pair_member(id));

DROP POLICY IF EXISTS "pair_update_member" ON public."Pair";
CREATE POLICY "pair_update_member"
ON public."Pair"
FOR UPDATE
TO authenticated
USING (public.is_pair_member(id))
WITH CHECK (public.is_pair_member(id));

-- ----------------------------------------------------------------------------
-- PairMember: members can read roster of their own pair
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "pair_member_select" ON public."PairMember";
CREATE POLICY "pair_member_select"
ON public."PairMember"
FOR SELECT
TO authenticated
USING (public.is_pair_member("pairId"));

-- ----------------------------------------------------------------------------
-- DailyReading & ShopItem: public-domain passages & catalog readable by auth users
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "daily_reading_select_all" ON public."DailyReading";
CREATE POLICY "daily_reading_select_all"
ON public."DailyReading"
FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "shop_item_select_all" ON public."ShopItem";
CREATE POLICY "shop_item_select_all"
ON public."ShopItem"
FOR SELECT
TO authenticated
USING (true);

-- ----------------------------------------------------------------------------
-- CheckIn (BLIND REVEAL ENFORCEMENT)
-- Partner A can read their own check-ins immediately, OR read Partner B's
-- check-in for a given studyDate ONLY AFTER Partner A has checked in for that date.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "check_in_select_blind_reveal" ON public."CheckIn";
CREATE POLICY "check_in_select_blind_reveal"
ON public."CheckIn"
FOR SELECT
TO authenticated
USING (
  "userId" = auth.uid()
  OR (
    public.is_pair_member("pairId")
    AND public.has_completed_study_date("pairId", "studyDate")
  )
);

DROP POLICY IF EXISTS "check_in_insert_self" ON public."CheckIn";
CREATE POLICY "check_in_insert_self"
ON public."CheckIn"
FOR INSERT
TO authenticated
WITH CHECK (
  "userId" = auth.uid()
  AND public.is_pair_member("pairId")
);

-- ----------------------------------------------------------------------------
-- Forfeit: members of the pair can read & manage their pair's forfeits
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "forfeit_select_member" ON public."Forfeit";
CREATE POLICY "forfeit_select_member"
ON public."Forfeit"
FOR SELECT
TO authenticated
USING (public.is_pair_member("pairId"));

DROP POLICY IF EXISTS "forfeit_insert_member" ON public."Forfeit";
CREATE POLICY "forfeit_insert_member"
ON public."Forfeit"
FOR INSERT
TO authenticated
WITH CHECK (
  public.is_pair_member("pairId")
  AND "issuedByUserId" = auth.uid()
);

DROP POLICY IF EXISTS "forfeit_update_owed_member" ON public."Forfeit";
CREATE POLICY "forfeit_update_owed_member"
ON public."Forfeit"
FOR UPDATE
TO authenticated
USING (
  public.is_pair_member("pairId")
  AND "owedByUserId" = auth.uid()
)
WITH CHECK (
  public.is_pair_member("pairId")
  AND "owedByUserId" = auth.uid()
);

-- ----------------------------------------------------------------------------
-- PairInventory: members can read & unlock items for their pair
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "pair_inventory_select_member" ON public."PairInventory";
CREATE POLICY "pair_inventory_select_member"
ON public."PairInventory"
FOR SELECT
TO authenticated
USING (public.is_pair_member("pairId"));

-- ----------------------------------------------------------------------------
-- ProWaitlist: authenticated users can insert & read only their own/pair signup
-- ----------------------------------------------------------------------------
ALTER TABLE public."ProWaitlist" ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "pro_waitlist_select_own" ON public."ProWaitlist";
CREATE POLICY "pro_waitlist_select_own"
ON public."ProWaitlist"
FOR SELECT
TO authenticated
USING (
  "userId" = auth.uid()
  OR ("pairId" IS NOT NULL AND public.is_pair_member("pairId"))
);

DROP POLICY IF EXISTS "pro_waitlist_insert_auth" ON public."ProWaitlist";
CREATE POLICY "pro_waitlist_insert_auth"
ON public."ProWaitlist"
FOR INSERT
TO authenticated
WITH CHECK (
  "userId" IS NULL OR "userId" = auth.uid()
);

-- Enable Supabase Realtime on Pair and CheckIn for live duo status updates
-- (Safe to run once; ignore if already added to supabase_realtime publication)
ALTER PUBLICATION supabase_realtime ADD TABLE public."Pair";
ALTER PUBLICATION supabase_realtime ADD TABLE public."PairMember";
ALTER PUBLICATION supabase_realtime ADD TABLE public."CheckIn";
ALTER PUBLICATION supabase_realtime ADD TABLE public."Forfeit";
