-- The Android tester list is over (launch, December 2026). The sign-up form and its routes are gone, and the
-- nightly cleanup empties the table from the first night the app is public on Google Play
-- (app/api/cleanup/route.js, lib/testers-removed.test.js). This removes the table itself, with any row still
-- in it. Run on the dev project first, then on production, after the deploy that removes the sign-up.
-- Safe to run again.
drop table if exists public.tester_signups;
