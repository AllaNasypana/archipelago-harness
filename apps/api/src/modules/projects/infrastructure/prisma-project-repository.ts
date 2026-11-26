import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../infrastructure/database/generated/prisma/client.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { prismaClientOf } from '../../../infrastructure/database/prisma-unit-of-work.js';
import {
  ProjectRepository,
  type NewProject,
  type ProjectView,
} from '../application/project-repository.js';
import { ProjectNameTakenError } from '../domain/errors.js';
import { priorityFromColumn, priorityToColumn } from './priority-column.js';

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
        select: {
          id: true,
          name: true,
          description: true,
          priority: true,
          version: true,
          archivedAt: true,
          createdAt: true,
        },
      });
      return {
        id: row.id,
        name: row.name,
        description: row.description,
        priority: priorityFromColumn(row.priority),
        status: row.archivedAt === null ? 'active' : 'archived',
        version: row.version,
        createdAt: row.createdAt,
      };
    } catch (error) {
      if (isNameKeyConflict(error)) throw new ProjectNameTakenError();
      throw error;
    }
  }
}
