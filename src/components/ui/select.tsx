import * as React from "react";
import { ChevronDown, Loader2 } from "lucide-react";

import { Field, fieldDescribedBy } from "@/components/ui/field";
import { cn } from "@/lib/cn";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps
  extends Omit<React.ComponentProps<"select">, "size" | "children"> {
  id: string;
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  optional?: boolean;
  options: SelectOption[];
  placeholder?: string;
  loading?: boolean;
  invalid?: boolean;
  containerClassName?: string;
}

export function Select({
  id,
  label,
  hint,
  error,
  optional,
  options,
  placeholder,
  loading = false,
  invalid = false,
  containerClassName,
  className,
  disabled,
  ...props
}: SelectProps) {
  const { "aria-describedby": externalDescribedBy, ...selectProps } = props;
  const describedBy =
    [fieldDescribedBy(id, error, hint), externalDescribedBy]
      .filter(Boolean)
      .join(" ") || undefined;
  const select = (
    <div className="relative">
      <select
        id={id}
        data-slot="select"
        aria-busy={loading || undefined}
        aria-invalid={invalid || Boolean(error) || undefined}
        aria-describedby={describedBy}
        disabled={disabled || loading}
        className={cn(
          "focus-ring h-12 w-full appearance-none rounded-field border border-border bg-surface px-4 pr-11 text-sm font-semibold text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] transition-all hover:border-border-strong focus-visible:border-primary disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-60 aria-invalid:border-danger aria-invalid:bg-danger-soft",
          className,
        )}
        {...selectProps}
      >
        {placeholder ? (
          <option value="" disabled>
            {loading ? "Loading options..." : placeholder}
          </option>
        ) : null}
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
      {loading ? (
        <Loader2
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 animate-spin text-primary"
        />
      ) : (
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-subtle"
        />
      )}
    </div>
  );

  if (!label) {
    return <div className={containerClassName}>{select}</div>;
  }

  return (
    <Field
      id={id}
      label={label}
      hint={hint}
      error={error}
      optional={optional}
      className={containerClassName}
    >
      {select}
    </Field>
  );
}
