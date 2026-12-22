import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../infrastructure/database/generated/prisma/client.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { prismaClientOf } from '../../../infrastructure/database/prisma-unit-of-work.js';
import {
  ProjectRepository,
  type NewProject,
  type ProjectChange,
  type ProjectView,
} from '../application/project-repository.js';
import type { ProjectCursor } from '../application/project-cursor.js';
import type { ProjectStatusFilter } from '../domain/project-status-filter.js';
import { ProjectNameTakenError } from '../domain/errors.js';
import {
  priorityFromColumn,
  priorityToColumn,
  type Priority,
} from '../../../common/priority.js';
import { toProjectView } from './prisma-project-row.js';

/** Under `@prisma/adapter-pg` the violated constraint is in `meta.driverAdapterError.cause`, not `meta.target`. */
function isNameKeyConflict(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return false;
  if (error.code !== 'P2002') return false;
  const cause = (
    error.meta as
      { driverAdapterError?: { cause?: { constraint?: unknown } } } | undefined
  )?.driverAdapterError?.cause;
  const constraint = cause?.constraint as
    { fields?: unknown; index?: unknown } | undefined;
  return (
    (Array.isArray(constraint?.fields) &&
      constraint.fields.includes('name_key')) ||
    constraint?.index === 'projects_workspace_id_name_key_key'
  );
}

const PROJECT_SELECT = {
  id: true,
  name: true,
  description: true,
  priority: true,
  version: true,
  archivedAt: true,
  createdAt: true,
} as const;

@Injectable()
export class PrismaProjectRepository extends ProjectRepository {
  /** No pre-check: the unique index on `(workspace_id, name_key)` is the only arbiter (ADR-015). */
  async create(
    project: NewProject,
    tx: TransactionContext,
  ): Promise<ProjectView> {
    try {
      const row = await prismaClientOf(tx).project.create({
        data: { ...project, priority: priorityToColumn(project.priority) },
        select: PROJECT_SELECT,
      });
      return toProjectView(row);
    } catch (error) {
      if (isNameKeyConflict(error)) throw new ProjectNameTakenError();
      throw error;
    }
  }

  /** ADR-013 keyset over (priority, name, id), ADR-018 `uk-x-icu` on every name comparison; bound parameters only. */
  async list(
    query: {
      workspaceId: string;
      status: ProjectStatusFilter;
      after: ProjectCursor | null;
      take: number;
    },
    tx: TransactionContext,
  ): Promise<ProjectView[]> {
    const status = {
      active: Prisma.sql`AND archived_at IS NULL`,
      archived: Prisma.sql`AND archived_at IS NOT NULL`,
      all: Prisma.empty,
    }[query.status];
    const { after } = query;
    const keyset = after
      ? Prisma.sql`AND (
          priority > ${priorityToColumn(after.priority)}::smallint
          OR (priority = ${priorityToColumn(after.priority)}::smallint
            AND name COLLATE "uk-x-icu" > ${after.name}::text COLLATE "uk-x-icu")
          OR (priority = ${priorityToColumn(after.priority)}::smallint
            AND name COLLATE "uk-x-icu" = ${after.name}::text COLLATE "uk-x-icu"
            AND id > ${after.id}::uuid)
        )`
      : Prisma.empty;
    const rows = await prismaClientOf(tx).$queryRaw<
      {
        id: string;
        name: string;
        description: string | null;
        priority: number;
        version: number;
        archived_at: Date | null;
        created_at: Date;
      }[]
    >`
      SELECT id::text AS id, name, description, priority, version, archived_at, created_at
      FROM app.projects
      WHERE workspace_id = ${query.workspaceId}::uuid ${status} ${keyset}
      ORDER BY priority ASC, name COLLATE "uk-x-icu" ASC, id ASC
      LIMIT ${query.take}`;
    return rows.map((row) =>
      toProjectView({
        id: row.id,
        name: row.name,
        description: row.description,
        priority: Number(row.priority),
        version: Number(row.version),
        archivedAt: row.archived_at,
        createdAt: row.created_at,
      }),
    );
  }

  async findById(
    id: string,
    tx: TransactionContext,
  ): Promise<{ workspaceId: string; project: ProjectView } | null> {
    const row = await prismaClientOf(tx).project.findUnique({
      where: { id },
      select: {
        id: true,
        workspaceId: true,
        name: true,
        description: true,
        priority: true,
        version: true,
        archivedAt: true,
        createdAt: true,
      },
    });
    if (!row) return null;
    const { workspaceId, ...rest } = row;
    return { workspaceId, project: toProjectView(rest) };
  }

  /** Matches only an Active row at `version`; the unique index decides a taken name key (ADR-012, ADR-015). */
  async update(
    change: ProjectChange,
    tx: TransactionContext,
  ): Promise<ProjectView | null> {
    const client = prismaClientOf(tx);
    try {
      const { count } = await client.project.updateMany({
        where: { id: change.id, version: change.version, archivedAt: null },
        data: {
          name: change.name,
          nameKey: change.nameKey,
          description: change.description,
          priority: priorityToColumn(change.priority),
          version: { increment: 1 },
        },
      });
      if (count === 0) return null;
    } catch (error) {
      if (isNameKeyConflict(error)) throw new ProjectNameTakenError();
      throw error;
    }
    const row = await client.project.findUniqueOrThrow({
      where: { id: change.id },
      select: PROJECT_SELECT,
    });
    return toProjectView(row);
  }

  /** Matches only an Active row, so a repeat writes nothing (ADR-016 §4). */
  archive(
    id: string,
    archivedAt: Date,
    tx: TransactionContext,
  ): Promise<ProjectView | null> {
    return this.setArchivedAt(id, archivedAt, tx);
  }

  /** `FOR SHARE` blocks a concurrent Archive until the caller's transaction ends (D-03-14). */
  async findForShare(
    id: string,
    tx: TransactionContext,
  ): Promise<{ id: string; workspaceId: string; archived: boolean } | null> {
    const rows = await prismaClientOf(tx).$queryRaw<
      { id: string; workspace_id: string; archived: boolean }[]
    >`
      SELECT id::text AS id, workspace_id::text AS workspace_id, archived_at IS NOT NULL AS archived
      FROM app.projects
      WHERE id = ${id}::uuid
      FOR SHARE`;
    const row = rows[0];
    return row
      ? { id: row.id, workspaceId: row.workspace_id, archived: row.archived }
      : null;
  }

  /** `ORDER BY id` under `FOR SHARE` locks the rows in ascending ID (D-06-14). */
  async findManyForShare(
    ids: string[],
    tx: TransactionContext,
  ): Promise<{ id: string; workspaceId: string; archived: boolean }[]> {
    const rows = await prismaClientOf(tx).$queryRaw<
      { id: string; workspace_id: string; archived: boolean }[]
    >`
      SELECT id::text AS id, workspace_id::text AS workspace_id, archived_at IS NOT NULL AS archived
      FROM app.projects
      WHERE id = ANY(${ids}::uuid[])
      ORDER BY id
      FOR SHARE`;
    return rows.map((row) => ({
      id: row.id,
      workspaceId: row.workspace_id,
      archived: row.archived,
    }));
  }

  /** `findById`'s shape under `FOR UPDATE`; waits for every `FOR SHARE` holder (R3). */
  async findForUpdate(
    id: string,
    tx: TransactionContext,
  ): Promise<{ workspaceId: string; project: ProjectView } | null> {
    const rows = await prismaClientOf(tx).$queryRaw<
      {
        id: string;
        workspace_id: string;
        name: string;
        description: string | null;
        priority: number;
        version: number;
        archived_at: Date | null;
        created_at: Date;
      }[]
    >`
      SELECT id::text AS id, workspace_id::text AS workspace_id, name, description, priority,
        version, archived_at, created_at
      FROM app.projects
      WHERE id = ${id}::uuid
      FOR UPDATE`;
    const row = rows[0];
    if (!row) return null;
    return {
      workspaceId: row.workspace_id,
      project: toProjectView({
        id: row.id,
        name: row.name,
        description: row.description,
        priority: Number(row.priority),
        version: Number(row.version),
        archivedAt: row.archived_at,
        createdAt: row.created_at,
      }),
    };
  }

  /** Matches only an Archived row, so a repeat writes nothing (ADR-016 §4). */
  restore(id: string, tx: TransactionContext): Promise<ProjectView | null> {
    return this.setArchivedAt(id, null, tx);
  }

  private async setArchivedAt(
    id: string,
    archivedAt: Date | null,
    tx: TransactionContext,
  ): Promise<ProjectView | null> {
    const client = prismaClientOf(tx);
    const { count } = await client.project.updateMany({
      where: { id, archivedAt: archivedAt ? null : { not: null } },
      data: { archivedAt, version: { increment: 1 } },
    });
    if (count === 0) return null;
    const row = await client.project.findUniqueOrThrow({
      where: { id },
      select: PROJECT_SELECT,
    });
    return toProjectView(row);
  }

  async findActive(
    workspaceId: string,
    tx: TransactionContext,
  ): Promise<{ id: string; name: string; priority: Priority }[]> {
    const rows = await prismaClientOf(tx).$queryRaw<
      { id: string; name: string; priority: number }[]
    >`
      SELECT id::text AS id, name, priority
      FROM app.projects
      WHERE workspace_id = ${workspaceId}::uuid AND archived_at IS NULL`;
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      priority: priorityFromColumn(row.priority),
    }));
  }

  async findPriorities(
    ids: string[],
    workspaceId: string,
    tx: TransactionContext,
  ): Promise<{ id: string; priority: Priority }[]> {
    const rows = await prismaClientOf(tx).$queryRaw<
      { id: string; priority: number }[]
    >`
      SELECT id::text AS id, priority
      FROM app.projects
      WHERE id = ANY(${ids}::uuid[]) AND workspace_id = ${workspaceId}::uuid`;
    return rows.map((row) => ({
      id: row.id,
      priority: priorityFromColumn(row.priority),
    }));
  }

  async findSummaries(
    ids: string[],
    workspaceId: string,
    tx: TransactionContext,
  ): Promise<{ id: string; name: string; archived: boolean }[]> {
    return prismaClientOf(tx).$queryRaw<
      { id: string; name: string; archived: boolean }[]
    >`
      SELECT id::text AS id, name, archived_at IS NOT NULL AS archived
      FROM app.projects
      WHERE workspace_id = ${workspaceId}::uuid AND id = ANY(${ids}::uuid[])`;
  }
}
