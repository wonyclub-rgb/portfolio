import { Router, type IRouter } from "express";
import {
  GetSettingsResponse,
  UpdateSettingsBody,
  UpdateSettingsResponse,
} from "@workspace/api-zod";
import { requireAuth, getOrgId } from "../lib/auth";
import { getSettingsMap, upsertSetting } from "../lib/crm/settings";
import { resetOrg } from "../lib/crm/seed";

const router: IRouter = Router();

router.use(requireAuth);

router.get("/settings", async (req, res): Promise<void> => {
  const orgId = getOrgId(req);
  const map = await getSettingsMap(orgId);
  const items = Object.entries(map).map(([key, value]) => ({ key, value }));
  res.json(GetSettingsResponse.parse(items));
});

router.put("/settings", async (req, res): Promise<void> => {
  const parsed = UpdateSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const orgId = getOrgId(req);
  for (const { key, value } of parsed.data.settings) {
    await upsertSetting(orgId, key, value);
  }
  const map = await getSettingsMap(orgId);
  const items = Object.entries(map).map(([key, value]) => ({ key, value }));
  res.json(UpdateSettingsResponse.parse(items));
});

router.post("/settings/reset", async (req, res): Promise<void> => {
  await resetOrg(getOrgId(req));
  res.json({ success: true });
});

export default router;
