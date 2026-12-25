import { db, customersTable, type InsertCustomer } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import { getSetting } from "./settings";

export async function createCustomerRecord(
  values: Omit<InsertCustomer, "customerCode"> & { customerCode?: string },
) {
  const prefix =
    (await getSetting(values.organizationId, "customerCodePrefix")) ?? "SA";
  const [inserted] = await db
    .insert(customersTable)
    .values({ ...values, customerCode: values.customerCode ?? "PENDING" })
    .returning();
  if (!values.customerCode) {
    const code = `${prefix}${String(inserted.id).padStart(5, "0")}`;
    const [updated] = await db
      .update(customersTable)
      .set({ customerCode: code })
      .where(
        and(
          eq(customersTable.id, inserted.id),
          eq(customersTable.organizationId, values.organizationId),
        ),
      )
      .returning();
    return updated;
  }
  return inserted;
}
