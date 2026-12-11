import { BUDGET_OPTIONS, CHANNEL_OPTIONS, LEAD_TYPE_OPTIONS, SPACE_TYPE_OPTIONS } from "../lib/fields";
import type { DupResult, FieldErrors, FieldKey, LeadValues } from "../types";
import { DupCard, DupChecking, DupClean, DupErrorCard } from "./DupCard";
import { Field } from "./Field";
import { ReferrerPicker } from "./ReferrerPicker";

export interface LeadFormProps {
  values: LeadValues;
  errors: FieldErrors;
  totalErrorCount: number;
  submitted: boolean;
  dup: DupResult;
  dupHandled: boolean;
  collabSubmitted: boolean;
  saveState: "idle" | "saving" | "error";
  saveError: string;
  visibleCount: number;
  onChange: (key: FieldKey, value: string) => void;
  onBlurField: (key: "companyName" | "phone") => void;
  onTouched: (key: FieldKey) => void;
  onClaim: () => void;
  onCollab: () => void;
  onMember: () => void;
  onSubmit: () => void;
  onReset: () => void;
  onLoadSample: () => void;
  onRetry: () => void;
}

const DUP_CHIP: Record<string, { text: string; cls: string }> = {
  idle: { text: "未查重", cls: "" },
  checking: { text: "查重中", cls: "chip-brand" },
  clean: { text: "查重通过", cls: "chip-ok" },
  hit: { text: "疑似重复", cls: "chip-warn" },
  error: { text: "未完成查重", cls: "chip-danger" },
};

export function LeadForm(props: LeadFormProps) {
  const {
    values,
    errors,
    totalErrorCount,
    submitted,
    dup,
    dupHandled,
    collabSubmitted,
    saveState,
    saveError,
    visibleCount,
    onChange,
    onBlurField,
    onTouched,
    onClaim,
    onCollab,
    onMember,
    onSubmit,
    onReset,
    onLoadSample,
    onRetry,
  } = props;

  const chip = DUP_CHIP[dup.status] ?? DUP_CHIP.idle;
  const isReferral = values.channel === "referral";
  const dupSource = dup.source ?? "company";

  const dupExtra = (source: "company" | "phone") => {
    if (dupSource !== source) return null;
    if (dup.status === "checking") return <DupChecking />;
    if (dup.status === "clean") return <DupClean checkedAt={dup.checkedAt} />;
    if (dup.status === "error") return <DupErrorCard message={dup.message} />;
    if (dup.status === "hit") {
      return (
        <DupCard
          dup={dup}
          handled={dupHandled}
          collabSubmitted={collabSubmitted}
          onClaim={onClaim}
          onCollab={onCollab}
          onMember={onMember}
        />
      );
    }
    return null;
  };

  return (
    <form
      className="card form-card"
      data-testid="lead-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <div className="form-head">
        <div className="crumbs">线索管理 / 招商工作台 / 新建线索</div>
        <div className="form-title-row">
          <h2 className="form-title">
            新建线索 <span className="mono form-code">SL-LEAD-NEW</span>
          </h2>
          <div className="chips">
            <span className="chip chip-brand" data-testid="field-count">
              可见 {visibleCount} / 规格 13
            </span>
            <span
              className={"chip " + chip.cls}
              data-testid="dup-status"
              data-status={dup.status}
            >
              {chip.text}
            </span>
          </div>
        </div>
        <p className="form-sub">
          录入后自动查重；命中公海可直接领取，命中他人私海需申请协同，已是会员则转到会员 360。
        </p>
      </div>

      <div className="form-body">
        {saveState === "error" ? (
          <div className="alert alert-danger" data-testid="save-error" role="alert">
            <div>
              <b>保存失败</b>
              <p>{saveError}</p>
            </div>
            <button type="button" className="btn btn-sm" onClick={onRetry} data-testid="retry-save">
              重试保存
            </button>
          </div>
        ) : null}

        {submitted && totalErrorCount > 0 ? (
          <div className="alert alert-danger" data-testid="validation-summary" role="alert">
            <b>共 {totalErrorCount} 项需要修正</b>
            <p>已用红框标出，请逐项检查必填项与手机号、面积格式。</p>
          </div>
        ) : null}

        {dup.status === "error" ? (
          <div className="alert alert-warn" data-testid="dup-failed-banner">
            <b>查重未完成</b>
            <p>查重服务暂无响应，可继续保存；线索会标记「未完成查重」，稍后可在详情页补查。</p>
          </div>
        ) : null}

        <section className="section">
          <h3 className="section-title">基本信息</h3>
          <div className="grid">
            <Field id="leadType" label="线索类型" required error={errors.leadType}>
              <div className="segmented" role="radiogroup" aria-label="线索类型">
                {LEAD_TYPE_OPTIONS.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    role="radio"
                    aria-checked={values.leadType === o.value}
                    className={"seg" + (values.leadType === o.value ? " is-on" : "")}
                    data-testid={"lead-type-" + o.value}
                    onClick={() => onChange("leadType", o.value)}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </Field>

            <Field
              id="creditCode"
              label="统一社会信用代码"
              hint="选填；填写后按 18 位编码校验"
              error={errors.creditCode}
            >
              <input
                id="creditCode"
                className="input mono"
                maxLength={18}
                placeholder="如 91310115MA1K3XY02Q"
                value={values.creditCode}
                data-testid="input-creditCode"
                onChange={(e) => onChange("creditCode", e.target.value.toUpperCase())}
                onBlur={() => onTouched("creditCode")}
              />
            </Field>

            <Field
              id="companyName"
              label="企业名称"
              required={values.leadType === "enterprise"}
              span
              hint={values.leadType === "individual" ? "个人线索可留空" : "输入失焦后自动查重"}
              error={errors.companyName}
              extra={dupExtra("company")}
            >
              <input
                id="companyName"
                className="input"
                placeholder="请输入企业全称"
                value={values.companyName}
                data-testid="input-companyName"
                onChange={(e) => onChange("companyName", e.target.value)}
                onBlur={() => {
                  onTouched("companyName");
                  onBlurField("companyName");
                }}
              />
            </Field>

            <Field id="contactName" label="联系人姓名" required error={errors.contactName}>
              <input
                id="contactName"
                className="input"
                placeholder="请输入联系人姓名"
                value={values.contactName}
                data-testid="input-contactName"
                onChange={(e) => onChange("contactName", e.target.value)}
                onBlur={() => onTouched("contactName")}
              />
            </Field>

            <Field id="jobTitle" label="职务" hint="选填，如行政总监" error={errors.jobTitle}>
              <input
                id="jobTitle"
                className="input"
                placeholder="请输入职务"
                value={values.jobTitle}
                data-testid="input-jobTitle"
                onChange={(e) => onChange("jobTitle", e.target.value)}
                onBlur={() => onTouched("jobTitle")}
              />
            </Field>
          </div>
        </section>

        <section className="section">
          <h3 className="section-title">联系方式与来源</h3>
          <div className="grid">
            <Field
              id="phone"
              label="手机号"
              required
              span
              hint="11 位手机号，失焦后按手机号查重；样例均为虚构号码"
              error={errors.phone}
              extra={dupExtra("phone")}
            >
              <input
                id="phone"
                className="input mono"
                inputMode="numeric"
                maxLength={11}
                placeholder="11 位手机号"
                value={values.phone}
                data-testid="input-phone"
                onChange={(e) => onChange("phone", e.target.value.replace(/\D/g, "").slice(0, 11))}
                onBlur={() => {
                  onTouched("phone");
                  onBlurField("phone");
                }}
              />
            </Field>

            <Field
              id="channel"
              label="来源渠道"
              required
              hint="选择「转介绍」后会追加转介绍人字段"
              error={errors.channel}
            >
              <select
                id="channel"
                className="select"
                value={values.channel}
                data-testid="input-channel"
                onChange={(e) => onChange("channel", e.target.value)}
                onBlur={() => onTouched("channel")}
              >
                <option value="">请选择来源渠道</option>
                {CHANNEL_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </Field>

            {isReferral ? (
              <Field
                id="referrer"
                label="转介绍人"
                required
                tag="来源为转介绍时出现"
                hint="可搜索在驻会员企业，选中后计入转介绍积分"
                error={errors.referrer}
              >
                <ReferrerPicker
                  value={values.referrer}
                  onChange={(v) => {
                    onChange("referrer", v);
                    onTouched("referrer");
                  }}
                />
              </Field>
            ) : null}
          </div>
        </section>

        <section className="section">
          <h3 className="section-title">意向需求</h3>
          <div className="grid">
            <Field id="spaceType" label="意向空间类型" required error={errors.spaceType}>
              <select
                id="spaceType"
                className="select"
                value={values.spaceType}
                data-testid="input-spaceType"
                onChange={(e) => onChange("spaceType", e.target.value)}
                onBlur={() => onTouched("spaceType")}
              >
                <option value="">请选择空间类型</option>
                {SPACE_TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field id="moveInDate" label="预计入驻时间" required error={errors.moveInDate}>
              <input
                id="moveInDate"
                type="month"
                className="input"
                value={values.moveInDate}
                data-testid="input-moveInDate"
                onChange={(e) => onChange("moveInDate", e.target.value)}
                onBlur={() => onTouched("moveInDate")}
              />
            </Field>

            <Field
              id="areaRange"
              label="意向面积区间"
              required
              hint="单位 ㎡，填写正整数，上限不小于下限"
              error={errors.areaMin ?? errors.areaMax}
            >
              <div className="range">
                <input
                  id="areaMin"
                  className="input"
                  inputMode="numeric"
                  placeholder="下限"
                  value={values.areaMin}
                  data-testid="input-areaMin"
                  onChange={(e) => onChange("areaMin", e.target.value)}
                  onBlur={() => onTouched("areaMin")}
                />
                <span className="range-sep">—</span>
                <input
                  id="areaMax"
                  className="input"
                  inputMode="numeric"
                  placeholder="上限"
                  value={values.areaMax}
                  data-testid="input-areaMax"
                  onChange={(e) => onChange("areaMax", e.target.value)}
                  onBlur={() => onTouched("areaMax")}
                />
                <span className="range-unit">㎡</span>
              </div>
            </Field>

            <Field id="budgetRange" label="预算区间" required error={errors.budgetRange}>
              <select
                id="budgetRange"
                className="select"
                value={values.budgetRange}
                data-testid="input-budgetRange"
                onChange={(e) => onChange("budgetRange", e.target.value)}
                onBlur={() => onTouched("budgetRange")}
              >
                <option value="">请选择预算区间</option>
                {BUDGET_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </section>

        <section className="section">
          <h3 className="section-title">备注</h3>
          <div className="grid">
            <Field
              id="remark"
              label="备注"
              span
              hint={`${values.remark.length} / 200`}
              error={errors.remark}
            >
              <textarea
                id="remark"
                className="textarea"
                rows={3}
                maxLength={220}
                placeholder="补充需求细节，如工位数量、装修计划、看房时间"
                value={values.remark}
                data-testid="input-remark"
                onChange={(e) => onChange("remark", e.target.value)}
                onBlur={() => onTouched("remark")}
              />
            </Field>
          </div>
        </section>
      </div>

      <div className="form-foot">
        <span className="foot-hint">
          保存后进入线索详情；查重失败时仍可保存并标记「未完成查重」。
        </span>
        <button type="button" className="btn" onClick={onLoadSample} data-testid="load-sample">
          载入样例
        </button>
        <button type="button" className="btn" onClick={onReset} data-testid="reset-form">
          重置
        </button>
        <button
          type="submit"
          className="btn btn-primary"
          disabled={saveState === "saving"}
          data-testid="save-btn"
        >
          {saveState === "saving" ? "保存中…" : "保存线索"}
        </button>
      </div>
    </form>
  );
}
