import { LOCATION_HINT, LOCATION_LABEL } from "../lib/fields";
import type { DupResult } from "../types";

interface DupCardProps {
  dup: DupResult;
  handled: boolean;
  collabSubmitted: boolean;
  onClaim: () => void;
  onCollab: () => void;
  onMember: () => void;
}

export function DupChecking() {
  return (
    <div className="dup-card is-checking" data-testid="dup-checking">
      <span className="spinner" aria-hidden="true" />
      <span>正在查重…</span>
      <span className="dup-time">比对线索库中的企业名称与手机号</span>
    </div>
  );
}

export function DupClean({ checkedAt }: { checkedAt?: string }) {
  return (
    <div className="dup-card is-clean" data-testid="dup-clean">
      <span className="ok-dot" aria-hidden="true" />
      <span>未发现重复线索</span>
      {checkedAt ? <span className="dup-time">查重于 {checkedAt}</span> : null}
    </div>
  );
}

export function DupErrorCard({ message }: { message?: string }) {
  return (
    <div className="dup-card is-error" data-testid="dup-error">
      <div className="dup-head">
        <span className="dup-icon">!</span>
        <strong>查重失败</strong>
        <span className="dup-badge badge-danger">可继续保存</span>
      </div>
      <p className="dup-msg">{message ?? "查重服务暂时不可用"}</p>
      <p className="dup-note">保存后线索会标记「未完成查重」，可在详情页重新发起查重。</p>
    </div>
  );
}

export function DupCard({ dup, handled, collabSubmitted, onClaim, onCollab, onMember }: DupCardProps) {
  if (dup.status !== "hit" || !dup.record) return null;
  const rec = dup.record;
  return (
    <div
      className={"dup-card loc-" + rec.location}
      data-testid="dup-card"
      data-location={rec.location}
    >
      <div className="dup-head">
        <span className="dup-icon">!</span>
        <strong>疑似重复</strong>
        <span className="dup-badge">{LOCATION_LABEL[rec.location]}</span>
        {dup.checkedAt ? <span className="dup-time">查重于 {dup.checkedAt}</span> : null}
      </div>
      <div className="dup-name">
        已有线索：<b>{rec.leadName}</b>
        <span className="dup-id">{rec.id}</span>
      </div>
      <dl className="dup-rows">
        <dt>当前负责人</dt>
        <dd>{rec.owner}</dd>
        <dt>所在位置</dt>
        <dd>{rec.site}</dd>
      </dl>
      <div className="dup-actions">
        {rec.location === "public" ? (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onClaim}
            disabled={handled}
            data-testid="action-claim"
          >
            {handled ? "已领取" : "直接领取"}
          </button>
        ) : null}
        {rec.location === "private" ? (
          <button
            type="button"
            className="btn btn-sm"
            onClick={onCollab}
            disabled={collabSubmitted}
            data-testid="action-collab"
          >
            {collabSubmitted ? "协同申请已提交" : "申请协同"}
          </button>
        ) : null}
        {rec.location === "member" ? (
          <button type="button" className="btn btn-sm" onClick={onMember} data-testid="action-member">
            转到会员 360
          </button>
        ) : null}
        <span className="dup-note">{LOCATION_HINT[rec.location]}</span>
      </div>
    </div>
  );
}
