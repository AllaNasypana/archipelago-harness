-- Hand-written: Prisma cannot express triggers (as the CHECKs of
-- 20261212121220_add_goal_progress_events). A Progress Event is append-only (BR-017, D-05-09):
-- the database refuses every UPDATE and DELETE of a row, and TRUNCATE of the table (D-05-11).

-- CreateFunction
CREATE FUNCTION goal_progress_events_refuse_change() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'app.goal_progress_events is append-only: % refused', TG_OP
    USING ERRCODE = 'restrict_violation';
END;
$$;

-- CreateTrigger
CREATE TRIGGER goal_progress_events_refuse_row_change
  BEFORE UPDATE OR DELETE ON "goal_progress_events"
  FOR EACH ROW EXECUTE FUNCTION goal_progress_events_refuse_change();

-- CreateTrigger
CREATE TRIGGER goal_progress_events_refuse_truncate
  BEFORE TRUNCATE ON "goal_progress_events"
  FOR EACH STATEMENT EXECUTE FUNCTION goal_progress_events_refuse_change();
