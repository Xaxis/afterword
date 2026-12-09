import type { Field } from "@afterword/core";

/** How wide a box is hints at how long the answer is. */
const WIDTH: Partial<Record<Field["type"], string>> = {
  date: "max-w-[16rem]",
  phone: "max-w-[16rem]",
  money: "max-w-[12rem]",
  number: "max-w-[10rem]",
  last4: "max-w-[8rem]",
  email: "max-w-[28rem]",
};

const DATE_HINT = 'For example, "March 27, 1948". A year on its own is fine.';

/** One field of an entry: its label always above, its hint under the label, the box below. */
export function FieldInput({
  field: f,
  value,
  error,
  letter = false,
  prefix = "f",
}: {
  field: Field;
  value?: string;
  error?: string;
  letter?: boolean;
  /** Keeps ids apart when one page holds several forms. */
  prefix?: string;
}) {
  const id = `${prefix}-${f.key}`;
  const hintId = `${id}-hint`;
  const errId = `${id}-error`;
  const hint = f.hint ?? (f.type === "date" ? DATE_HINT : undefined);
  const describedBy =
    [hint ? hintId : null, error ? errId : null].filter(Boolean).join(" ") || undefined;
  const invalid = error ? true : undefined;

  if (f.type === "choice" || f.type === "yesno") {
    const options = f.type === "yesno" ? ["Yes", "No"] : (f.options ?? []);
    const current =
      f.type === "yesno" ? (value === "yes" ? "Yes" : value === "no" ? "No" : value) : value;
    return (
      <fieldset id={id} className="mb-8" aria-describedby={describedBy}>
        <legend className="label">{f.label}</legend>
        {hint ? (
          <span id={hintId} className="hint">
            {hint}
          </span>
        ) : null}
        {error ? (
          <span id={errId} className="field-error">
            {error}
          </span>
        ) : null}
        <div className="mt-1">
          {options.map((o) => (
            <label key={o} className="choice">
              <input
                type="radio"
                name={f.key}
                value={f.type === "yesno" ? o.toLowerCase() : o}
                defaultChecked={current === o}
              />
              <span>{o}</span>
            </label>
          ))}
          {current && !options.includes(current) ? (
            <label className="choice">
              <input type="radio" name={f.key} value={current} defaultChecked />
              <span>{current}</span>
            </label>
          ) : null}
        </div>
      </fieldset>
    );
  }

  const common = {
    id,
    name: f.key,
    defaultValue: value ?? "",
    "aria-describedby": describedBy,
    "aria-invalid": invalid,
  } as const;

  return (
    <div className="mb-8">
      <label htmlFor={id} className="label">
        {f.label}
      </label>
      {hint ? (
        <span id={hintId} className="hint">
          {hint}
        </span>
      ) : null}
      {error ? (
        <span id={errId} className="field-error">
          {error}
        </span>
      ) : null}
      {f.type === "long" ? (
        <textarea
          {...common}
          className={`input ${letter ? "input-letter" : ""}`}
          rows={letter ? 14 : 5}
        />
      ) : (
        <input
          {...common}
          className={`input ${WIDTH[f.type] ?? ""} ${f.type === "last4" ? "code" : ""}`}
          type={
            f.type === "email"
              ? "email"
              : f.type === "url"
                ? "url"
                : f.type === "phone"
                  ? "tel"
                  : "text"
          }
          inputMode={
            f.type === "last4" || f.type === "number"
              ? "numeric"
              : f.type === "money"
                ? "decimal"
                : undefined
          }
          autoComplete="off"
          spellCheck={f.type === "text" ? undefined : false}
        />
      )}
    </div>
  );
}
