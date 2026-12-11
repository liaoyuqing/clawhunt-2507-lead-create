import { describe, expect, it } from "vitest";
import { FIELD_SPECS } from "../../src/lib/fields";
import { validateLead } from "../../src/lib/validate";
import type { LeadValues } from "../../src/types";

const TODAY = new Date("2026-12-11T10:00:00+08:00");

const base: LeadValues = {
  leadType: "enterprise",
  companyName: "澜川数字（虚构）",
  creditCode: "",
  contactName: "林岸",
  jobTitle: "行政总监",
  phone: "13900001234",
  channel: "website",
  referrer: "",
  spaceType: "office",
  areaMin: "120",
  areaMax: "180",
  moveInDate: "2027-03",
  budgetRange: "30to50",
  remark: "",
};

const EMPTY_REQUIRED: LeadValues = {
  ...base,
  companyName: "",
  contactName: "",
  phone: "",
  channel: "",
  spaceType: "",
  areaMin: "",
  areaMax: "",
  moveInDate: "",
  budgetRange: "",
};

describe("字段规格", () => {
  it("恰好 13 个字段，且包含条件字段转介绍人", () => {
    expect(FIELD_SPECS).toHaveLength(13);
    expect(FIELD_SPECS.map((f) => f.key)).toContain("referrer");
    expect(FIELD_SPECS.filter((f) => f.required)).toHaveLength(9);
  });
});

describe("validateLead", () => {
  it("完整表单没有错误", () => {
    expect(validateLead(base, TODAY)).toEqual({});
  });

  it("必填项缺失时逐项报错", () => {
    const errors = validateLead(EMPTY_REQUIRED, TODAY);
    expect(Object.keys(errors).sort()).toEqual(
      [
        "areaMax",
        "areaMin",
        "budgetRange",
        "channel",
        "companyName",
        "contactName",
        "moveInDate",
        "phone",
        "spaceType",
      ].sort()
    );
  });

  it("手机号必须是以 1 开头的 11 位数字", () => {
    expect(validateLead({ ...base, phone: "1390000123" }, TODAY).phone).toContain("11 位");
    expect(validateLead({ ...base, phone: "23900001234" }, TODAY).phone).toContain("13-19");
    expect(validateLead({ ...base, phone: "139000012345" }, TODAY).phone).toContain("11 位");
    expect(validateLead({ ...base, phone: "13900001234" }, TODAY).phone).toBeUndefined();
  });

  it("意向面积必须是正整数且上限不小于下限", () => {
    expect(validateLead({ ...base, areaMin: "0" }, TODAY).areaMin).toContain("正整数");
    expect(validateLead({ ...base, areaMin: "-20" }, TODAY).areaMin).toContain("正整数");
    expect(validateLead({ ...base, areaMax: "12.5" }, TODAY).areaMax).toContain("正整数");
    expect(validateLead({ ...base, areaMin: "300", areaMax: "200" }, TODAY).areaMax).toContain("不能小于下限");
    expect(validateLead({ ...base, areaMin: "80", areaMax: "80" }, TODAY)).toEqual({});
  });

  it("统一社会信用代码按 18 位校验，选填可留空", () => {
    expect(validateLead({ ...base, creditCode: "91310115MA1K3XY02" }, TODAY).creditCode).toBeTruthy();
    expect(validateLead({ ...base, creditCode: "91310115MA1K3XY02O" }, TODAY).creditCode).toBeTruthy();
    expect(validateLead({ ...base, creditCode: "" }, TODAY).creditCode).toBeUndefined();
    expect(validateLead({ ...base, creditCode: "91310115MA1K3XY02Q" }, TODAY)).toEqual({});
  });

  it("来源为转介绍时转介绍人必填且必须是驻会员企业", () => {
    expect(validateLead({ ...base, channel: "referral" }, TODAY).referrer).toContain("必填");
    expect(validateLead({ ...base, channel: "referral", referrer: "不存在企业" }, TODAY).referrer).toContain(
      "在驻会员企业"
    );
    expect(validateLead({ ...base, channel: "referral", referrer: "云栖文创（虚构）" }, TODAY)).toEqual({});
    expect(validateLead({ ...base, channel: "website", referrer: "" }, TODAY)).toEqual({});
  });

  it("预计入驻时间不能早于当前月份", () => {
    expect(validateLead({ ...base, moveInDate: "2026-11" }, TODAY).moveInDate).toContain("不能早于");
    expect(validateLead({ ...base, moveInDate: "2026-12" }, TODAY)).toEqual({});
  });

  it("个人线索允许企业名称为空", () => {
    expect(validateLead({ ...base, leadType: "individual", companyName: "" }, TODAY)).toEqual({});
    expect(validateLead({ ...base, companyName: "" }, TODAY).companyName).toBe("企业名称为必填项");
  });

  it("备注不超过 200 字符", () => {
    expect(validateLead({ ...base, remark: "字".repeat(201) }, TODAY).remark).toContain("200");
    expect(validateLead({ ...base, remark: "字".repeat(200) }, TODAY)).toEqual({});
  });
});
