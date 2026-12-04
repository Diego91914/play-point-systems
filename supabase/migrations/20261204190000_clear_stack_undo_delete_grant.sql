-- The undo RPC deletes only the leaderboard row created by the exact
-- match-completing score it reverses. Keep this permission scoped to the
-- server role used by the trusted API.
grant delete on table public.ppl_clear_stack_scores to service_role;
