import { MEMBER_COMPANIES } from "../data/mock";
import type { FieldErrors, LeadValues } from "../types";
import { monthKey } from "./time";

export const PHONE_RE = /^1[3-9]\d{9}$/;
export const CREDIT_CODE_RE = /^[0-9A-HJ-NPQRTUWXY]{18}$/;
const INT_RE = /^\d+$/;

export const MAX_AREA = 20000;
export const MAX_REMARK = 200;

export function validateLead(values: LeadValues, today: Date = new Date()): FieldErrors {
  const errors: FieldErrors = {};
  const company = values.companyName.trim();
  const contact = values.contactName.trim();
  const phone = values.phone.trim();

  if (values.leadType !== "enterprise" && values.leadType !== "individual") {
    errors.leadType = "请选择线索类型";
  }
  if (values.leadType === "enterprise" && !company) {
    errors.companyName = "企业名称为必填项";
  } else if (company && company.length < 2) {
    errors.companyName = "企业名称至少 2 个字符";
  } else if (company.length > 60) {
    errors.companyName = "企业名称不超过 60 个字符";
  }

  const credit = values.creditCode.trim().toUpperCase();
  if (credit && !CREDIT_CODE_RE.test(credit)) {
    errors.creditCode = "统一社会信用代码应为 18 位数字或大写字母";
  }

  if (!contact) errors.contactName = "联系人姓名为必填项";
  else if (contact.length < 2) errors.contactName = "联系人姓名至少 2 个字符";

  if (values.jobTitle.trim().length > 30) errors.jobTitle = "职务不超过 30 个字符";

  if (!phone) errors.phone = "手机号为必填项";
  else if (!PHONE_RE.test(phone)) errors.phone = "手机号应为 11 位数字，且以 13-19 开头";

  if (!values.channel) errors.channel = "请选择来源渠道";

  if (values.channel === "referral") {
    const referrer = values.referrer.trim();
    if (!referrer) errors.referrer = "来源为转介绍时，转介绍人为必填项";
    else if (!MEMBER_COMPANIES.some((m) => m.name === referrer)) {
      errors.referrer = "请从在驻会员企业中选择转介绍人";
    }
  }

  if (!values.spaceType) errors.spaceType = "请选择意向空间类型";

  const min = values.areaMin.trim();
  const max = values.areaMax.trim();
  if (!min) errors.areaMin = "意向面积区间为必填项";
  else if (!INT_RE.test(min) || Number(min) <= 0) errors.areaMin = "意向面积须为正整数（单位 ㎡）";
  else if (Number(min) > MAX_AREA) errors.areaMin = "意向面积超出可选范围";

  if (!max) errors.areaMax = "请填写面积区间上限";
  else if (!INT_RE.test(max) || Number(max) <= 0) errors.areaMax = "意向面积须为正整数（单位 ㎡）";
  else if (Number(max) > MAX_AREA) errors.areaMax = "意向面积超出可选范围";
  else if (INT_RE.test(min) && Number(min) > 0 && Number(max) < Number(min)) {
    errors.areaMax = "区间上限不能小于下限";
  }

  if (!values.moveInDate) errors.moveInDate = "请选择预计入驻时间";
  else if (!/^\d{4}-\d{2}$/.test(values.moveInDate)) errors.moveInDate = "预计入驻时间格式应为年月";
  else if (values.moveInDate < monthKey(today)) errors.moveInDate = "预计入驻时间不能早于当前月份";

  if (!values.budgetRange) errors.budgetRange = "请选择预算区间";

  if (values.remark.length > MAX_REMARK) errors.remark = `备注不超过 ${MAX_REMARK} 个字符`;

  return errors;
}

const ISSUE_GROUP: Record<string, string> = {
  areaMin: "areaRange",
  areaMax: "areaRange",
};

export const errorIssueCount = (errors: FieldErrors): number =>
  new Set(Object.keys(errors).map((key) => ISSUE_GROUP[key] ?? key)).size;

export const requiredFieldKeys = (): string[] =>
  ["companyName", "contactName", "phone", "channel", "spaceType", "areaRange", "moveInDate", "budgetRange"];
