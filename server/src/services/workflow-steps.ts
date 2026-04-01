import { and, eq, asc } from "drizzle-orm";
import type { Db } from "@boligents/db";
import { workflowSteps } from "@boligents/db";
import { notFound } from "../errors.js";

export function workflowStepsService(db: Db) {
  return {
    listByRoutine: (routineId: string) =>
      db.select()
        .from(workflowSteps)
        .where(eq(workflowSteps.routineId, routineId))
        .orderBy(asc(workflowSteps.stepOrder)),

    create: (routineId: string, data: {
      stepType: string;
      label: string;
      description?: string;
      config?: Record<string, unknown>;
      stepOrder?: number;
    }) =>
      db.insert(workflowSteps)
        .values({
          routineId,
          stepType: data.stepType,
          label: data.label,
          description: data.description ?? null,
          config: data.config ?? {},
          stepOrder: data.stepOrder ?? 0,
        })
        .returning()
        .then((rows) => rows[0]),

    update: (id: string, data: Partial<{
      stepType: string;
      label: string;
      description: string | null;
      config: Record<string, unknown>;
      stepOrder: number;
    }>) =>
      db.update(workflowSteps)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(workflowSteps.id, id))
        .returning()
        .then((rows) => rows[0] ?? null),

    delete: (id: string) =>
      db.delete(workflowSteps).where(eq(workflowSteps.id, id)),

    reorder: async (routineId: string, stepIds: string[]) => {
      for (let i = 0; i < stepIds.length; i++) {
        await db.update(workflowSteps)
          .set({ stepOrder: i, updatedAt: new Date() })
          .where(and(eq(workflowSteps.id, stepIds[i]!), eq(workflowSteps.routineId, routineId)));
      }
      return db.select()
        .from(workflowSteps)
        .where(eq(workflowSteps.routineId, routineId))
        .orderBy(asc(workflowSteps.stepOrder));
    },
  };
}
