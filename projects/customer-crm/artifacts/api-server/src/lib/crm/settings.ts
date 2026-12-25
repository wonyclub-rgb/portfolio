import { db, settingsTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import { defaultSettings } from "./defaults";

export async function getSettingsMap(
  organizationId: number,
): Promise<Record<string, string>> {
  const rows = await db
    .select()
    .from(settingsTable)
    .where(eq(settingsTable.organizationId, organizationId));
  const map: Record<string, string> = { ...defaultSettings() };
  for (const row of rows) {
    map[row.key] = row.value;
  }
  return map;
}

export async function getSetting(
  organizationId: number,
  key: string,
): Promise<string | undefined> {
  const [row] = await db
    .select()
    .from(settingsTable)
    .where(
      and(
        eq(settingsTable.organizationId, organizationId),
        eq(settingsTable.key, key),
      ),
    );
  if (row) return row.value;
  return defaultSettings()[key];
}

export async function upsertSetting(
  organizationId: number,
  key: string,
  value: string,
): Promise<void> {
  const [existing] = await db
    .select()
    .from(settingsTable)
    .where(
      and(
        eq(settingsTable.organizationId, organizationId),
        eq(settingsTable.key, key),
      ),
    );
  if (existing) {
    await db
      .update(settingsTable)
      .set({ value })
      .where(eq(settingsTable.id, existing.id));
  } else {
    await db.insert(settingsTable).values({ organizationId, key, value });
  }
}
