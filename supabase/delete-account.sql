-- =====================================================
-- Self-service account deletion for Adkar Champ
-- =====================================================
-- Run this in the Supabase SQL Editor (safe to run multiple times).
-- Called by the app (Profile -> Delete Account) and by the website's
-- /delete-account page as supabase.rpc('delete_account').
--
-- Deletes only the caller's own login. adkar_streaks and user_preferences
-- rows go with it through ON DELETE CASCADE.
-- =====================================================

CREATE OR REPLACE FUNCTION public.delete_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not signed in';
  END IF;

  DELETE FROM auth.users WHERE id = auth.uid();
END;
$$;

-- Functions are executable by everyone by default: allow signed-in users only.
REVOKE ALL ON FUNCTION public.delete_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_account() TO authenticated;
