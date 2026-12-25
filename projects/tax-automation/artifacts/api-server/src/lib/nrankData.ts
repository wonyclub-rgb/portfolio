import {
  db,
  nrankProductsTable,
  nrankRankRecordsTable,
} from "@workspace/db";
import { inArray, desc } from "drizzle-orm";

type ProductRow = typeof nrankProductsTable.$inferSelect;
type RecordRow = typeof nrankRankRecordsTable.$inferSelect;

/**
 * Return the most recent rank record per product id.
 */
export async function latestRecordsFor(
  productIds: number[],
): Promise<Map<number, RecordRow>> {
  const map = new Map<number, RecordRow>();
  if (productIds.length === 0) return map;
  const rows = await db
    .select()
    .from(nrankRankRecordsTable)
    .where(inArray(nrankRankRecordsTable.productId, productIds))
    .orderBy(
      nrankRankRecordsTable.productId,
      desc(nrankRankRecordsTable.trackingDate),
      desc(nrankRankRecordsTable.id),
    );
  for (const r of rows) {
    if (!map.has(r.productId)) map.set(r.productId, r);
  }
  return map;
}

/**
 * Serialize a product row to the NrankProduct API shape, deriving the
 * current/previous rank and status from its latest rank record.
 */
export function serializeProduct(
  p: ProductRow,
  latest: RecordRow | undefined,
) {
  return {
    id: p.id,
    productName: p.productName,
    sellerName: p.sellerName,
    productUrl: p.productUrl,
    productCode: p.productCode,
    category: p.category,
    baseKeyword: p.baseKeyword,
    keywordId: p.keywordId,
    price: latest ? latest.price : p.price,
    registeredDate: p.registeredDate,
    memo: p.memo,
    createdAt: p.createdAt.toISOString(),
    currentRank: latest ? latest.currentRank : null,
    previousRank: latest ? latest.previousRank : null,
    status: latest ? latest.status : "순위권외",
  };
}
