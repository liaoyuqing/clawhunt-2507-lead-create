import { useState } from "react";
import { MEMBER_COMPANIES } from "../data/mock";

interface Props {
  value: string;
  onChange: (value: string) => void;
}

export function ReferrerPicker({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const list = MEMBER_COMPANIES.filter((m) => m.name.includes(query.trim()));

  return (
    <div className="combo">
      <input
        id="referrer"
        className="input"
        autoComplete="off"
        placeholder="搜索在驻会员企业，如「云栖」"
        value={value}
        data-testid="referrer-input"
        onChange={(e) => {
          onChange(e.target.value);
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => {
          setQuery(value);
          setOpen(true);
        }}
        onBlur={() => window.setTimeout(() => setOpen(false), 140)}
      />
      {open ? (
        <ul className="combo-list" data-testid="referrer-list">
          {list.length === 0 ? <li className="combo-empty">没有匹配的在驻会员企业</li> : null}
          {list.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                onMouseDown={() => {
                  onChange(m.name);
                  setOpen(false);
                }}
              >
                <span>{m.name}</span>
                <span className="subtle">{m.site}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
