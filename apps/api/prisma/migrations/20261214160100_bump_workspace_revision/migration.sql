-- Hand-written: Prisma cannot express triggers. D-05-20: every write to a row of a table with
-- workspace_id raises app.workspaces.revision of that Workspace in the writer's own transaction.
-- The triggers are deferred constraint triggers, so the Workspace row is locked only at COMMIT,
-- after every lock of ADR-014's order and D-04-12: an immediate trigger would deadlock a progress
-- update against a Contribution write. Premise: one Workspace per transaction.

-- CreateFunction
CREATE FUNCTION workspaces_bump_revision() RETURNS trigger
LANGUAGE plpgsql
SET search_path = app, pg_temp AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE app.workspaces SET revision = revision + 1 WHERE id = NEW.workspace_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE app.workspaces SET revision = revision + 1 WHERE id = OLD.workspace_id;
  ELSE
    UPDATE app.workspaces SET revision = revision + 1 WHERE id = NEW.workspace_id;
    IF OLD.workspace_id IS DISTINCT FROM NEW.workspace_id THEN
      UPDATE app.workspaces SET revision = revision + 1 WHERE id = OLD.workspace_id;
    END IF;
  END IF;
  RETURN NULL;
END;
$$;

-- CreateTrigger
CREATE CONSTRAINT TRIGGER memberships_bump_workspace_revision
  AFTER INSERT OR UPDATE OR DELETE ON "memberships"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION workspaces_bump_revision();

-- CreateTrigger
CREATE CONSTRAINT TRIGGER projects_bump_workspace_revision
  AFTER INSERT OR UPDATE OR DELETE ON "projects"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION workspaces_bump_revision();

-- CreateTrigger
CREATE CONSTRAINT TRIGGER goals_bump_workspace_revision
  AFTER INSERT OR UPDATE OR DELETE ON "goals"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION workspaces_bump_revision();

-- CreateTrigger
CREATE CONSTRAINT TRIGGER goal_transitions_bump_workspace_revision
  AFTER INSERT OR UPDATE OR DELETE ON "goal_transitions"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION workspaces_bump_revision();

-- CreateTrigger
CREATE CONSTRAINT TRIGGER goal_progress_events_bump_workspace_revision
  AFTER INSERT OR UPDATE OR DELETE ON "goal_progress_events"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION workspaces_bump_revision();

-- CreateTrigger
CREATE CONSTRAINT TRIGGER workspace_time_zones_bump_workspace_revision
  AFTER INSERT OR UPDATE OR DELETE ON "workspace_time_zones"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION workspaces_bump_revision();

-- CreateTrigger
CREATE CONSTRAINT TRIGGER weeks_bump_workspace_revision
  AFTER INSERT OR UPDATE OR DELETE ON "weeks"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION workspaces_bump_revision();

-- CreateTrigger
CREATE CONSTRAINT TRIGGER contributions_bump_workspace_revision
  AFTER INSERT OR UPDATE OR DELETE ON "contributions"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION workspaces_bump_revision();
