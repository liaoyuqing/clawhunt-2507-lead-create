import { budgetLabel, channelLabel, leadTypeLabel, spaceTypeLabel } from "../lib/fields";
import type { SavedLead } from "../types";

interface Props {
  lead: SavedLead;
  onCreateAgain: () => void;
}

export function DetailView({ lead, onCreateAgain }: Props) {
  const v = lead.values;
  const rows: { k: string; v: string; mono?: boolean }[] = [
    { k: "线索类型", v: leadTypeLabel(v.leadType) },
    { k: "企业名称", v: v.companyName || "—" },
    { k: "统一社会信用代码", v: v.creditCode || "未填写", mono: true },
    { k: "联系人姓名", v: v.contactName || "—" },
    { k: "职务", v: v.jobTitle || "未填写" },
    { k: "手机号", v: v.phone || "—", mono: true },
    { k: "来源渠道", v: channelLabel(v.channel) },
  ];
  if (v.channel === "referral") rows.push({ k: "转介绍人", v: v.referrer || "—" });
  rows.push(
    { k: "意向空间类型", v: spaceTypeLabel(v.spaceType) },
    { k: "意向面积区间", v: v.areaMin && v.areaMax ? `${v.areaMin} - ${v.areaMax} ㎡` : "—" },
    { k: "预计入驻时间", v: v.moveInDate || "—" },
    { k: "预算区间", v: budgetLabel(v.budgetRange) },
    { k: "备注", v: v.remark || "—" }
  );

  return (
    <div className="page" data-testid="detail-view">
      <div className="crumbs">线索管理 / 招商工作台 / 线索详情</div>
      <div className="card detail-card">
        <div className="detail-hero">
          <div>
            <div className="detail-id mono" data-testid="detail-id">
              {lead.id}
            </div>
            <h2 className="detail-title">{v.companyName || v.contactName || "未命名线索"}</h2>
            <div className="chips">
              <span className="chip chip-brand">新建 · 待分配</span>
              {lead.duplicateFlag ? (
                <span className="chip chip-warn" data-testid="detail-dup-flag">
                  未完成查重
                </span>
              ) : (
                <span className="chip chip-ok">查重通过</span>
              )}
              <span className="chip">来源：{channelLabel(v.channel)}</span>
            </div>
            <p className="subtle detail-meta">
              创建人：演示业务员 · 创建时间 {lead.savedAt} · 查重时间 {lead.dupCheckedAt}
            </p>
          </div>
          <div className="detail-actions">
            <button type="button" className="btn" onClick={onCreateAgain} data-testid="back-to-form">
              再建一条
            </button>
          </div>
        </div>

        {lead.duplicateFlag ? (
          <div className="alert alert-warn detail-alert" data-testid="detail-dup-alert">
            <b>该线索未完成查重</b>
            <p>
              保存时查重结果：{lead.duplicateSummary}。线索已标记「未完成查重」，建议 24 小时内补查后再分配。
            </p>
          </div>
        ) : (
          <div className="alert alert-ok detail-alert">
            <b>查重通过</b>
            <p>保存时查重结果：{lead.duplicateSummary}。</p>
          </div>
        )}

        <div className="kv-grid">
          {rows.map((r) => (
            <div className={"kv" + (r.k === "备注" ? " kv-wide" : "")} key={r.k} data-testid={"detail-kv-" + r.k}>
              <dt>{r.k}</dt>
              <dd className={r.mono ? "mono" : ""}>{r.v}</dd>
            </div>
          ))}
        </div>

        <div className="detail-section">
          <h4>操作记录</h4>
          <ul className="tl" data-testid="detail-timeline">
            <li>
              <span className="tl-dot" />
              <div>
                <b>保存成功</b>
                <p className="subtle">
                  {lead.savedAt} · 线索编号 {lead.id}
                </p>
              </div>
            </li>
            <li>
              <span className={"tl-dot " + (lead.duplicateFlag ? "is-warn" : "is-ok")} />
              <div>
                <b>{lead.duplicateFlag ? "查重未完成" : "查重通过"}</b>
                <p className="subtle">
                  {lead.dupCheckedAt} · {lead.duplicateSummary}
                </p>
              </div>
            </li>
            <li>
              <span className="tl-dot" />
              <div>
                <b>线索已进入公海池</b>
                <p className="subtle">待招商业务员领取，领取后归属自动变更</p>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
