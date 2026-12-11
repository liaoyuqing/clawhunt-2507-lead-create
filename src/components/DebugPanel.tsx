import type { DupOverride, DupStatus, LogEntry, SaveOverride } from "../types";

const DUP_OPTIONS: { value: DupOverride; label: string }[] = [
  { value: "auto", label: "自动（按 mock 规则）" },
  { value: "hit-public", label: "公海命中" },
  { value: "hit-private", label: "他人私海命中" },
  { value: "hit-member", label: "已签约会员命中" },
  { value: "error", label: "查重失败" },
];

const SAVE_OPTIONS: { value: SaveOverride; label: string }[] = [
  { value: "auto", label: "正常保存" },
  { value: "error", label: "保存报错" },
];

const STATES: { key: DupStatus; label: string }[] = [
  { key: "idle", label: "未查重" },
  { key: "checking", label: "查重请求中" },
  { key: "hit", label: "命中疑似重复" },
  { key: "clean", label: "未发现重复" },
  { key: "error", label: "查重失败" },
];

interface Props {
  dupOverride: DupOverride;
  saveOverride: SaveOverride;
  onDupOverride: (v: DupOverride) => void;
  onSaveOverride: (v: SaveOverride) => void;
  dupStatus: DupStatus;
  saveState: "idle" | "saving" | "error";
  logs: LogEntry[];
}

export function DebugPanel(props: Props) {
  const { dupOverride, saveOverride, onDupOverride, onSaveOverride, dupStatus, saveState, logs } = props;
  return (
    <div className="aside">
      <section className="card panel" data-testid="debug-panel">
        <div className="panel-title">
          <span>原型调试</span>
          <span className="chip chip-brand">评审可切换</span>
        </div>
        <p className="panel-note">
          状态可用右侧开关强制切换，便于复现验收所需的每一种画面；线上版本移除此面板。
        </p>
        <label className="debug-row">
          <span>查重模拟</span>
          <select
            className="select"
            data-testid="debug-dup"
            value={dupOverride}
            onChange={(e) => onDupOverride(e.target.value as DupOverride)}
          >
            {DUP_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="debug-row">
          <span>保存模拟</span>
          <select
            className="select"
            data-testid="debug-save"
            value={saveOverride}
            onChange={(e) => onSaveOverride(e.target.value as SaveOverride)}
          >
            {SAVE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className="card panel">
        <div className="panel-title">
          <span>查重状态机</span>
          <span className="mono subtle">dup.status</span>
        </div>
        <ul className="state-list">
          {STATES.map((s) => (
            <li
              key={s.key}
              className={"state-item" + (dupStatus === s.key ? " is-on state-" + s.key : "")}
              data-testid={"state-" + s.key}
            >
              <span className="dot" />
              <span>{s.label}</span>
              <span className="mono state-key">{s.key}</span>
            </li>
          ))}
        </ul>
        <div className="state-save">
          保存状态：<b data-testid="save-state">{saveState === "saving" ? "保存中" : saveState === "error" ? "保存失败" : "待保存"}</b>
        </div>
      </section>

      <section className="card panel">
        <div className="panel-title">
          <span>交互事件</span>
          <span className="mono subtle">{logs.length}</span>
        </div>
        <ul className="log" data-testid="event-log">
          {logs.length === 0 ? <li className="log-empty">暂无事件</li> : null}
          {logs.slice(0, 7).map((l, i) => (
            <li key={i} className={"log-item log-" + l.kind}>
              <span className="mono log-time">{l.time}</span>
              <span>{l.text}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
