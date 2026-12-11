import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DebugPanel } from "./components/DebugPanel";
import { DetailView } from "./components/DetailView";
import { LeadForm } from "./components/LeadForm";
import { Modal } from "./components/Modal";
import { MEMBER_COMPANIES, SAMPLE_VALUES } from "./data/mock";
import { checkDuplicate, skipReason } from "./lib/dupcheck";
import { FIELD_SPECS, LOCATION_LABEL } from "./lib/fields";
import { saveLead } from "./lib/save";
import { nowClock } from "./lib/time";
import { errorIssueCount, validateLead } from "./lib/validate";
import type {
  DupOverride,
  DupResult,
  DupSource,
  FieldErrors,
  FieldKey,
  LeadValues,
  LogEntry,
  SaveOverride,
  SavedLead,
} from "./types";

const EMPTY: LeadValues = {
  leadType: "enterprise",
  companyName: "",
  creditCode: "",
  contactName: "",
  jobTitle: "",
  phone: "",
  channel: "",
  referrer: "",
  spaceType: "",
  areaMin: "",
  areaMax: "",
  moveInDate: "",
  budgetRange: "",
  remark: "",
};

const FIELD_TOTAL = FIELD_SPECS.length;

export default function App() {
  const [values, setValues] = useState<LeadValues>(EMPTY);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [dup, setDup] = useState<DupResult>({ status: "idle" });
  const [dupHandled, setDupHandled] = useState(false);
  const [collabSubmitted, setCollabSubmitted] = useState(false);
  const [dupOverride, setDupOverride] = useState<DupOverride>("auto");
  const [saveOverride, setSaveOverride] = useState<SaveOverride>("auto");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "error">("idle");
  const [saveError, setSaveError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [collabOpen, setCollabOpen] = useState(false);
  const [memberOpen, setMemberOpen] = useState(false);
  const [collabNote, setCollabNote] = useState("希望共同跟进，协助安排看房。");
  const [lead, setLead] = useState<SavedLead | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [toast, setToast] = useState<{ text: string; kind: "ok" | "warn" | "error" } | null>(null);

  const seqRef = useRef(0);
  const lastSourceRef = useRef<DupSource | null>(null);
  const valuesRef = useRef(values);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((text: string, kind: "ok" | "warn" | "error" = "ok") => {
    setToast({ text, kind });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  const log = useCallback((kind: LogEntry["kind"], text: string) => {
    setLogs((prev) => [{ time: nowClock(), kind, text }, ...prev].slice(0, 40));
  }, []);

  const runDupCheck = useCallback(
    async (source: DupSource, vals: LeadValues, override: DupOverride) => {
      const args = { companyName: vals.companyName, phone: vals.phone, source, override };
      const skip = skipReason(args);
      if (skip) {
        setDup({ status: "idle" });
        log("dup", skip);
        return;
      }
      const seq = ++seqRef.current;
      lastSourceRef.current = source;
      setDup({ status: "checking", source });
      log("dup", source === "company" ? "企业名称失焦，发起查重" : "手机号失焦，发起查重");
      try {
        const res = await checkDuplicate(args);
        if (seq !== seqRef.current) return;
        setDup(res);
        setDupHandled(false);
        setCollabSubmitted(false);
        if (res.status === "hit" && res.record) {
          log("dup", `查重命中：${LOCATION_LABEL[res.record.location]} · ${res.record.leadName}`);
        } else if (res.status === "error") {
          log("dup", "查重失败，可继续保存并标记未完成查重");
        } else {
          log("dup", "查重通过，未发现重复线索");
        }
      } catch (err) {
        if (seq !== seqRef.current) return;
        setDup({ status: "error", source, message: String(err) });
        log("error", "查重请求异常");
      }
    },
    [log]
  );

  useEffect(() => {
    const src = lastSourceRef.current;
    if (!src) return;
    void runDupCheck(src, valuesRef.current, dupOverride);
    // 仅在调试开关变化时重跑，避免与失焦查重互相触发
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dupOverride]);

  const errors = useMemo(() => validateLead(values), [values]);
  const totalErrorCount = errorIssueCount(errors);

  const displayErrors = useMemo(() => {
    const out: FieldErrors = {};
    (Object.keys(errors) as FieldKey[]).forEach((k) => {
      if (submitted || touched[k]) out[k] = errors[k];
    });
    return out;
  }, [errors, submitted, touched]);

  const visibleCount = values.channel === "referral" ? FIELD_TOTAL : FIELD_TOTAL - 1;

  const duplicateSummary = useMemo(() => {
    if (dup.status === "hit" && dup.record) {
      return `命中${LOCATION_LABEL[dup.record.location]}线索 ${dup.record.id}`;
    }
    if (dup.status === "error") return "查重服务失败";
    if (dup.status === "clean") return "未发现重复";
    return "未执行查重";
  }, [dup]);

  const handleChange = useCallback(
    (key: FieldKey, value: string) => {
      const next = { ...valuesRef.current, [key]: value };
      if (key === "channel" && value !== "referral") next.referrer = "";
      valuesRef.current = next;
      setValues(next);
      const sourceOfField: DupSource | null =
        key === "companyName" ? "company" : key === "phone" ? "phone" : null;
      if (sourceOfField && dup.status !== "checking" && dup.source === sourceOfField) {
        setDup({ status: "idle" });
      }
      if (saveState === "error") {
        setSaveState("idle");
        setSaveError("");
      }
    },
    [dup.status, dup.source, saveState]
  );

  const onTouched = useCallback((key: FieldKey) => {
    setTouched((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  }, []);

  const onBlurField = useCallback(
    (key: "companyName" | "phone") => {
      const source: DupSource = key === "companyName" ? "company" : "phone";
      void runDupCheck(source, valuesRef.current, dupOverride);
    },
    [runDupCheck, dupOverride]
  );

  const doSave = useCallback(async () => {
    setSaveState("saving");
    setSaveError("");
    log("save", "提交保存请求");
    try {
      const saved = await saveLead({
        values,
        duplicateFlag: dup.status !== "clean",
        duplicateSummary,
        dupCheckedAt: dup.checkedAt ?? "—",
        override: saveOverride,
      });
      setLead(saved);
      setSaveState("idle");
      log("save", `保存成功，跳转线索详情 ${saved.id}`);
      showToast("线索已保存，正在打开详情", "ok");
      window.scrollTo({ top: 0 });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setSaveState("error");
      setSaveError(msg);
      log("error", msg);
      showToast("保存失败，请重试", "error");
    }
  }, [values, dup, duplicateSummary, saveOverride, log, showToast]);

  const handleSubmit = useCallback(() => {
    setSubmitted(true);
    if (totalErrorCount > 0) {
      log("form", `校验未通过：${totalErrorCount} 项需修正`);
      showToast(`有 ${totalErrorCount} 项需要修正`, "error");
      window.setTimeout(() => {
        const first = document.querySelector<HTMLElement>(".field.is-error");
        first?.scrollIntoView({ block: "center", behavior: "smooth" });
      }, 60);
      return;
    }
    if (dup.status === "hit" && !dupHandled) {
      log("action", "命中疑似重复线索，弹出保存二次确认");
      setConfirmOpen(true);
      return;
    }
    void doSave();
  }, [totalErrorCount, dup.status, dupHandled, log, showToast, doSave]);

  const resetAll = useCallback(() => {
    seqRef.current += 1;
    lastSourceRef.current = null;
    valuesRef.current = EMPTY;
    setValues(EMPTY);
    setTouched({});
    setSubmitted(false);
    setDup({ status: "idle" });
    setDupHandled(false);
    setCollabSubmitted(false);
    setSaveState("idle");
    setSaveError("");
    setLead(null);
    log("form", "表单已重置");
  }, [log]);

  const loadSample = useCallback(() => {
    seqRef.current += 1;
    lastSourceRef.current = null;
    valuesRef.current = { ...SAMPLE_VALUES };
    setValues({ ...SAMPLE_VALUES });
    setTouched({});
    setSubmitted(false);
    setDup({ status: "idle" });
    setDupHandled(false);
    setCollabSubmitted(false);
    log("form", "载入样例数据（虚构）");
    showToast("已载入虚构样例数据", "ok");
  }, [log, showToast]);

  const onClaim = useCallback(() => {
    setDupHandled(true);
    log("action", `直接领取公海线索 ${dup.record?.id ?? ""}`);
    showToast("已领取该线索，当前负责人变更为我", "ok");
  }, [dup.record, log, showToast]);

  const onCollabSubmit = useCallback(() => {
    setCollabOpen(false);
    setCollabSubmitted(true);
    setDupHandled(true);
    log("action", `已向 ${dup.record?.owner ?? "负责人"} 提交协同申请`);
    showToast("协同申请已提交，等待负责人确认", "ok");
  }, [dup.record, log, showToast]);

  const onMemberConfirm = useCallback(() => {
    setMemberOpen(false);
    setDupHandled(true);
    log("action", "转到会员 360 查看会员合同");
    showToast("已转到会员 360（原型以弹窗代替页面跳转）", "warn");
  }, [log, showToast]);

  const memberInfo = useMemo(() => {
    const name = dup.record?.leadName ?? "";
    return MEMBER_COMPANIES.find((m) => name.includes(m.name.replace("（虚构）", ""))) ?? null;
  }, [dup.record]);

  useEffect(() => {
    (window as unknown as Record<string, unknown>).__PROTO__ = {
      snapshot: () => ({
        values,
        dup,
        errorCount: totalErrorCount,
        saveState,
        view: lead ? "detail" : "form",
      }),
    };
  }, [values, dup, totalErrorCount, saveState, lead]);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">MS</span>
          <span>会员空间平台</span>
          <span className="brand-sub">招商业务员工作台</span>
        </div>
        <nav className="topnav">
          <span className="topnav-item is-active">线索</span>
          <span className="topnav-item">会员</span>
          <span className="topnav-item">商机</span>
          <span className="topnav-item">协同</span>
        </nav>
        <div className="topbar-spacer" />
        <span className="chip chip-brand">原型 · 演示数据</span>
        <div className="user">
          <span className="avatar">演</span>
          <span>招商业务员（演示账号）</span>
        </div>
      </header>

      <div className="shell">
        <aside className="sidenav">
          <div className="nav-group">工作台</div>
          <div className="nav-item">
            <span className="nav-dot" />
            今日概览
          </div>
          <div className="nav-item is-active">
            <span className="nav-dot" />
            新建线索
          </div>
          <div className="nav-item">
            <span className="nav-dot" />
            我的线索
          </div>
          <div className="nav-group">资源</div>
          <div className="nav-item">
            <span className="nav-dot" />
            公海池
          </div>
          <div className="nav-item">
            <span className="nav-dot" />
            会员档案
          </div>
          <div className="nav-item">
            <span className="nav-dot" />
            协同申请
          </div>
          <div className="nav-foot">原型仅覆盖 SL-LEAD-NEW</div>
        </aside>

        <main className="workspace">
          <div className="main-col">
            {lead ? (
              <DetailView lead={lead} onCreateAgain={resetAll} />
            ) : (
              <>
                <div className="proto-strip">
                  <b>可点击原型</b>
                  <span>
                    表单、查重、校验、保存全部由真实前端状态驱动，数据来自本地 mock；右侧面板可切换查重与保存结果，复现各类画面。
                  </span>
                </div>
                <LeadForm
                  values={values}
                  errors={displayErrors}
                  totalErrorCount={totalErrorCount}
                  submitted={submitted}
                  dup={dup}
                  dupHandled={dupHandled}
                  collabSubmitted={collabSubmitted}
                  saveState={saveState}
                  saveError={saveError}
                  visibleCount={visibleCount}
                  onChange={handleChange}
                  onBlurField={onBlurField}
                  onTouched={onTouched}
                  onClaim={onClaim}
                  onCollab={() => {
                    setCollabOpen(true);
                    log("action", "打开协同申请弹窗");
                  }}
                  onMember={() => {
                    setMemberOpen(true);
                    log("action", "打开会员 360 跳转提示");
                  }}
                  onSubmit={handleSubmit}
                  onReset={resetAll}
                  onLoadSample={loadSample}
                  onRetry={() => void doSave()}
                />
              </>
            )}
          </div>

          <DebugPanel
            dupOverride={dupOverride}
            saveOverride={saveOverride}
            onDupOverride={setDupOverride}
            onSaveOverride={setSaveOverride}
            dupStatus={dup.status}
            saveState={saveState}
            logs={logs}
          />
        </main>
      </div>

      <Modal
        open={confirmOpen}
        title="该线索疑似重复"
        onClose={() => setConfirmOpen(false)}
        testId="dup-confirm-modal"
        footer={
          <>
            <button type="button" className="btn" onClick={() => setConfirmOpen(false)}>
              返回处理
            </button>
            <button
              type="button"
              className="btn btn-primary"
              data-testid="confirm-save"
              onClick={() => {
                setConfirmOpen(false);
                void doSave();
              }}
            >
              仍要保存
            </button>
          </>
        }
      >
        <p>
          已有线索「{dup.record?.leadName}」由 {dup.record?.owner} 负责，位于
          {dup.record ? LOCATION_LABEL[dup.record.location] : "—"}。
        </p>
        <p className="subtle">继续保存将新建一条线索，请确认已与负责人沟通或已领取。</p>
      </Modal>

      <Modal
        open={collabOpen}
        title="申请协同"
        onClose={() => setCollabOpen(false)}
        testId="collab-modal"
        footer={
          <>
            <button type="button" className="btn" onClick={() => setCollabOpen(false)}>
              取消
            </button>
            <button type="button" className="btn btn-primary" data-testid="collab-submit" onClick={onCollabSubmit}>
              提交申请
            </button>
          </>
        }
      >
        <p>
          目标线索：{dup.record?.leadName} · 负责人 {dup.record?.owner}
        </p>
        <label className="field">
          <span className="field-label">申请说明</span>
          <textarea
            className="textarea"
            rows={3}
            value={collabNote}
            onChange={(e) => setCollabNote(e.target.value)}
            data-testid="collab-note"
          />
        </label>
        <p className="subtle">提交后负责人会收到协同通知，确认前你只能查看该线索的基本信息。</p>
      </Modal>

      <Modal
        open={memberOpen}
        title="转到会员 360"
        onClose={() => setMemberOpen(false)}
        testId="member-modal"
        footer={
          <button type="button" className="btn btn-primary" data-testid="member-confirm" onClick={onMemberConfirm}>
            知道了
          </button>
        }
      >
        <p>
          「{dup.record?.leadName}」已是签约会员，不建议继续按新线索跟进，请转到会员 360 查看合同与空间使用情况。
        </p>
        <dl className="dup-rows">
          <dt>会员空间</dt>
          <dd>{memberInfo?.site ?? "A 座 11F"}</dd>
          <dt>会员负责人</dt>
          <dd>{dup.record?.owner ?? "沈栗"}</dd>
          <dt>线索编号</dt>
          <dd className="mono">{dup.record?.id ?? "—"}</dd>
        </dl>
      </Modal>

      {toast ? (
        <div className={"toast toast-" + toast.kind} data-testid="toast" role="status">
          {toast.text}
        </div>
      ) : null}
    </div>
  );
}
