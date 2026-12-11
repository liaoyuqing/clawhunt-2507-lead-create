import { DUP_FAILURE_TAIL, DUP_RECORDS } from "../data/mock";
import type { DupOverride, DupResult, DupSource } from "../types";
import { nowStamp } from "./time";

export const DUP_LATENCY_MS = 1200;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const hitResult = (index: number, source: DupSource): DupResult => {
  const rec = DUP_RECORDS[index];
  return {
    status: "hit",
    source,
    record: {
      id: rec.id,
      leadName: rec.leadName,
      owner: rec.owner,
      location: rec.location,
      site: rec.site,
      updatedAt: rec.updatedAt,
    },
    checkedAt: nowStamp(),
  };
};

export interface DupCheckArgs {
  companyName: string;
  phone: string;
  source: DupSource;
  override: DupOverride;
}

/**
 * 查重 mock：真实原型里这里换成 GET /api/v1/leads/duplicate-check?company_name=&phone=
 * 规则见 README「mock 契约」。
 */
export async function checkDuplicate(args: DupCheckArgs, latencyMs: number = DUP_LATENCY_MS): Promise<DupResult> {
  if (latencyMs > 0) await wait(latencyMs);

  if (args.override === "error") {
    return {
      status: "error",
      source: args.source,
      message: "查重服务暂时不可用（mock 503），不影响保存",
      checkedAt: nowStamp(),
    };
  }
  if (args.override === "hit-public") return hitResult(0, args.source);
  if (args.override === "hit-private") return hitResult(1, args.source);
  if (args.override === "hit-member") return hitResult(2, args.source);

  const phone = args.phone.trim();
  if (phone.endsWith(DUP_FAILURE_TAIL)) {
    return {
      status: "error",
      source: args.source,
      message: "查重服务超时（mock），可继续保存并标记未完成查重",
      checkedAt: nowStamp(),
    };
  }

  const byPhone = DUP_RECORDS.findIndex((r) => phone.length === 11 && phone.endsWith(r.tail));
  if (byPhone >= 0) return hitResult(byPhone, args.source);

  const name = args.companyName.trim();
  const byName = DUP_RECORDS.findIndex((r) => name.length >= 2 && r.matchName.some((k) => name.includes(k)));
  if (byName >= 0) return hitResult(byName, args.source);

  return { status: "clean", source: args.source, checkedAt: nowStamp() };
}

export const skipReason = (args: DupCheckArgs): string | null => {
  if (args.source === "company") {
    const name = args.companyName.trim();
    if (name.length < 2) return "企业名称少于 2 个字符，暂不查重";
    return null;
  }
  const phone = args.phone.trim();
  if (phone.length !== 11) return "手机号未填满 11 位，暂不查重";
  return null;
};
