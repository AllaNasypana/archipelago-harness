import { Injectable } from '@nestjs/common';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { prismaClientOf } from '../../../infrastructure/database/prisma-unit-of-work.js';
import { WorkspaceRepository } from '../application/workspace-repository.js';

@Injectable()
export class PrismaWorkspaceRepository extends WorkspaceRepository {
  async createPersonal(
    ownerUserId: string,
    tx: TransactionContext,
  ): Promise<string> {
    const client = prismaClientOf(tx);
    const { id: workspaceId } = await client.workspace.create({
      data: { kind: 'PERSONAL' },
      select: { id: true },
    });
    await client.membership.create({
      data: { workspaceId, userId: ownerUserId, role: 'OWNER' },
    });
    return workspaceId;
  }

  async findWorkspaceIdOf(
    userId: string,
    tx: TransactionContext,
  ): Promise<string | null> {
    const membership = await prismaClientOf(tx).membership.findUnique({
      where: { userId },
      select: { workspaceId: true },
    });
    return membership?.workspaceId ?? null;
  }

  async revisionOf(
    workspaceId: string,
    tx: TransactionContext,
  ): Promise<string> {
    const { revision } = await prismaClientOf(tx).workspace.findUniqueOrThrow({
      where: { id: workspaceId },
      select: { revision: true },
    });
    return revision.toString();
  }
}
