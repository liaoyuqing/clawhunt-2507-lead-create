import type { ReactNode } from "react";

interface FieldProps {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  span?: boolean;
  tag?: string;
  children: ReactNode;
  extra?: ReactNode;
}

export function Field({ id, label, required, hint, error, span, tag, children, extra }: FieldProps) {
  return (
    <div
      className={"field" + (span ? " col-2" : "") + (error ? " is-error" : "")}
      data-field={id}
      data-testid={"field-" + id}
    >
      <label className="field-label" htmlFor={id}>
        <span>
          {label}
          {required ? <span className="req">*</span> : <span className="opt">选填</span>}
        </span>
        {tag ? <span className="field-tag">{tag}</span> : null}
      </label>
      {children}
      {error ? (
        <p className="field-error" role="alert" data-testid={"error-" + id}>
          {error}
        </p>
      ) : hint ? (
        <p className="field-hint">{hint}</p>
      ) : null}
      {extra}
    </div>
  );
}
