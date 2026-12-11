import type { DupLocation, DupRecord } from "../types";

/** 仅在驻会员企业（虚构），用于转介绍人搜索。 */
export const MEMBER_COMPANIES: { id: string; name: string; site: string }[] = [
  { id: "m-01", name: "云栖文创（虚构）", site: "A 座 8F" },
  { id: "m-02", name: "青梧科技（虚构）", site: "A 座 11F" },
  { id: "m-03", name: "恒石建工（虚构）", site: "B 座 3F" },
  { id: "m-04", name: "澄海数据（虚构）", site: "B 座 9F" },
  { id: "m-05", name: "南屿设计（虚构）", site: "C 座 2F" },
  { id: "m-06", name: "拾光教育（虚构）", site: "C 座 6F" },
];

/** 查重 mock 库：命中按线索名称关键字与手机号尾号两条规则。 */
export const DUP_RECORDS: (DupRecord & { matchName: string[]; tail: string })[] = [
  {
    id: "LEAD-2026-0412",
    leadName: "泊岸文创（拟入驻）",
    owner: "未分配",
    location: "public",
    site: "A 座 3F 意向 · 公海池",
    updatedAt: "2026-11-28 14:20",
    matchName: ["泊岸"],
    tail: "0001",
  },
  {
    id: "LEAD-2026-0397",
    leadName: "恒石建工（虚构）",
    owner: "周野",
    location: "private",
    site: "B 座 12F · 招商二组",
    updatedAt: "2026-12-02 09:41",
    matchName: ["恒石"],
    tail: "0002",
  },
  {
    id: "LEAD-2025-1188",
    leadName: "青梧科技（虚构）",
    owner: "沈栗",
    location: "member",
    site: "A 座 11F · 已签约至 2027-06",
    updatedAt: "2026-11-19 16:05",
    matchName: ["青梧"],
    tail: "0003",
  },
];

export const DUP_FAILURE_TAIL = "0009";

export const DUPLICATE_LOCATION_ORDER: DupLocation[] = ["public", "private", "member"];

/** 表单样例（虚构），用于「载入样例」按钮与截图。 */
export const SAMPLE_VALUES = {
  leadType: "enterprise" as const,
  companyName: "澜川数字（虚构）",
  creditCode: "91310115MA1K3XY02Q",
  contactName: "林岸",
  jobTitle: "行政总监",
  phone: "13900001234",
  channel: "website" as const,
  referrer: "",
  spaceType: "office" as const,
  areaMin: "120",
  areaMax: "180",
  moveInDate: "2027-03",
  budgetRange: "30to50",
  remark: "计划 3 月完成装修，希望朝南采光，需 12 个工位。",
};
