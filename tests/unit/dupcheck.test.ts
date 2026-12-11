import { describe, expect, it } from "vitest";
import { checkDuplicate } from "../../src/lib/dupcheck";
import { saveLead, nextLeadId } from "../../src/lib/save";
import type { DupOverride, LeadValues } from "../../src/types";

const check = (phone: string, companyName = "示例企业", override: DupOverride = "auto") =>
  checkDuplicate({ phone, companyName, source: "phone", override }, 0);

describe("checkDuplicate（mock 契约）", () => {
  it("手机号尾号 0001 命中公海线索", async () => {
    const res = await check("13900000001");
    expect(res.status).toBe("hit");
    expect(res.record?.location).toBe("public");
    expect(res.record?.owner).toBe("未分配");
    expect(res.record?.leadName).toContain("泊岸");
  });

  it("手机号尾号 0002 命中他人私海", async () => {
    const res = await check("13900000002");
    expect(res.record?.location).toBe("private");
    expect(res.record?.owner).toBe("周野");
  });

  it("手机号尾号 0003 命中已签约会员", async () => {
    const res = await check("13900000003");
    expect(res.record?.location).toBe("member");
    expect(res.record?.owner).toBe("沈栗");
  });

  it("手机号尾号 0009 返回查重失败", async () => {
    const res = await check("13900000009");
    expect(res.status).toBe("error");
    expect(res.message).toContain("可继续保存");
  });

  it("企业名称关键字同样命中", async () => {
    expect((await check("13900001234", "泊岸文创")).record?.location).toBe("public");
    expect((await check("13900001234", "恒石建工")).record?.location).toBe("private");
    expect((await check("13900001234", "青梧科技")).record?.location).toBe("member");
  });

  it("无匹配时返回 clean", async () => {
    const res = await check("13900005555", "无关企业名");
    expect(res.status).toBe("clean");
    expect(res.record).toBeUndefined();
  });

  it("调试开关可强制任意结果", async () => {
    expect((await check("13900005555", "无关企业名", "hit-public")).record?.location).toBe("public");
    expect((await check("13900005555", "无关企业名", "hit-private")).record?.location).toBe("private");
    expect((await check("13900005555", "无关企业名", "hit-member")).record?.location).toBe("member");
    expect((await check("13900005555", "无关企业名", "error")).status).toBe("error");
  });
});

describe("saveLead", () => {
  const values: LeadValues = {
    leadType: "enterprise",
    companyName: "澜川数字（虚构）",
    creditCode: "",
    contactName: "林岸",
    jobTitle: "",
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

  it("保存成功返回线索编号与未完成查重标记", async () => {
    const lead = await saveLead(
      {
        values,
        duplicateFlag: true,
        duplicateSummary: "查重服务失败",
        dupCheckedAt: "2026-12-11 11:20:00",
        override: "auto",
      },
      0
    );
    expect(lead.id).toMatch(/^LEAD-2026-\d{4}$/);
    expect(lead.duplicateFlag).toBe(true);
    expect(lead.duplicateSummary).toBe("查重服务失败");
  });

  it("保存开关为 error 时抛出可读错误", async () => {
    await expect(
      saveLead(
        { values, duplicateFlag: false, duplicateSummary: "未发现重复", dupCheckedAt: "—", override: "error" },
        0
      )
    ).rejects.toThrow("保存失败");
  });

  it("nextLeadId 生成稳定格式", () => {
    expect(nextLeadId(1234)).toBe("LEAD-2026-2234");
  });
});
