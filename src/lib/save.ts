import type { LeadValues, SavedLead, SaveOverride } from "../types";
import { nowStamp } from "./time";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function nextLeadId(seed = Date.now()): string {
  const n = 1000 + (seed % 9000);
  return `LEAD-2026-${n}`;
}

export interface SaveArgs {
  values: LeadValues;
  duplicateFlag: boolean;
  duplicateSummary: string;
  dupCheckedAt: string;
  override: SaveOverride;
}

/**
 * 保存 mock：真实接口为 POST /api/v1/leads（见 README「对接点」）。
 * 失败时抛出 Error，由页面展示「保存报错」状态并允许重试。
 */
export async function saveLead(args: SaveArgs, latencyMs = 900): Promise<SavedLead> {
  if (latencyMs > 0) await wait(latencyMs);
  if (args.override === "error") {
    throw new Error("保存失败：线索服务返回 500（mock），本次填写内容已保留，可重试");
  }
  return {
    id: nextLeadId(),
    values: args.values,
    savedAt: nowStamp(),
    duplicateFlag: args.duplicateFlag,
    duplicateSummary: args.duplicateSummary,
    dupCheckedAt: args.dupCheckedAt,
  };
}
