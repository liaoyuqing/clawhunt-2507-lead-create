import type { Channel, DupLocation, LeadType, SpaceType } from "../types";

export interface FieldSpec {
  key: string;
  label: string;
  required: boolean;
  note?: string;
}

/** 平台验收口径：13 个字段，转介绍人为条件字段（仅来源=转介绍时出现）。 */
export const FIELD_SPECS: FieldSpec[] = [
  { key: "leadType", label: "线索类型", required: true },
  { key: "companyName", label: "企业名称", required: true },
  { key: "creditCode", label: "统一社会信用代码", required: false, note: "选填" },
  { key: "contactName", label: "联系人姓名", required: true },
  { key: "jobTitle", label: "职务", required: false, note: "选填" },
  { key: "phone", label: "手机号", required: true },
  { key: "channel", label: "来源渠道", required: true },
  { key: "referrer", label: "转介绍人", required: false, note: "仅转介绍" },
  { key: "spaceType", label: "意向空间类型", required: true },
  { key: "areaRange", label: "意向面积区间", required: true },
  { key: "moveInDate", label: "预计入驻时间", required: true },
  { key: "budgetRange", label: "预算区间", required: true },
  { key: "remark", label: "备注", required: false, note: "选填" },
];

export const LEAD_TYPE_OPTIONS: { value: LeadType; label: string }[] = [
  { value: "enterprise", label: "企业" },
  { value: "individual", label: "个人" },
];

export const CHANNEL_OPTIONS: { value: Channel; label: string }[] = [
  { value: "website", label: "官网申请" },
  { value: "event", label: "活动收集" },
  { value: "referral", label: "转介绍" },
  { value: "call", label: "电话进线" },
  { value: "field", label: "地推" },
];

export const SPACE_TYPE_OPTIONS: { value: SpaceType; label: string }[] = [
  { value: "office", label: "独立办公室" },
  { value: "flex", label: "联合办公工位" },
  { value: "meeting", label: "会议室（长租）" },
  { value: "venue", label: "活动场地" },
  { value: "showroom", label: "展厅 / 路演厅" },
];

export const BUDGET_OPTIONS: { value: string; label: string }[] = [
  { value: "lt15", label: "1.5 万元以下 / 月" },
  { value: "15to30", label: "1.5 - 3 万元 / 月" },
  { value: "30to50", label: "3 - 5 万元 / 月" },
  { value: "gt50", label: "5 万元以上 / 月" },
  { value: "undecided", label: "暂未确定" },
];

export const LOCATION_LABEL: Record<DupLocation, string> = {
  public: "公海",
  private: "他人私海",
  member: "已签约会员",
};

export const LOCATION_HINT: Record<DupLocation, string> = {
  public: "该线索在公海池，可直接领取后跟进。",
  private: "已有负责人，可申请协同，由负责人确认后共同跟进。",
  member: "该企业已是签约会员，请转到会员 360 查看合同与空间信息。",
};

export const labelOf = <T extends string>(
  options: { value: T; label: string }[],
  value: T | ""
): string => options.find((o) => o.value === value)?.label ?? "—";

export const channelLabel = (value: Channel | ""): string => labelOf(CHANNEL_OPTIONS, value);
export const spaceTypeLabel = (value: SpaceType | ""): string => labelOf(SPACE_TYPE_OPTIONS, value);
export const budgetLabel = (value: string): string => labelOf(BUDGET_OPTIONS, value);
export const leadTypeLabel = (value: LeadType): string => labelOf(LEAD_TYPE_OPTIONS, value);
