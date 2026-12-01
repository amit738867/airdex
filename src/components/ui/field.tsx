import * as React from "react";
import { AlertCircle } from "lucide-react";

import { cn } from "@/lib/cn";

export function fieldIds(id: string) {
  return {
    hint: `${id}-hint`,
    error: `${id}-error`,
  };
}

export function fieldDescribedBy(
  id: string,
  error?: React.ReactNode,
  hint?: React.ReactNode,
) {
  const ids = fieldIds(id);
  const values = [hint ? ids.hint : null, error ? ids.error : null].filter(
    Boolean,
  );

  return values.length > 0 ? values.join(" ") : undefined;
}

export interface FieldProps {
  id: string;
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  required?: boolean;
  optional?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function Field({
  id,
  label,
  hint,
  error,
  required = false,
  optional = false,
  className,
  children,
}: FieldProps) {
  const ids = fieldIds(id);

  return (
    <div className={cn("flex w-full flex-col gap-2", className)}>
      <label
        htmlFor={id}
        className="flex items-center justify-between gap-2 text-[10px] font-black tracking-[0.2em] text-muted uppercase"
      >
        <span>
          {label}
          {required ? (
            <span className="ml-1 text-danger" aria-hidden="true">
              *
            </span>
          ) : null}
        </span>
        {optional ? (
          <span className="font-bold tracking-[0.12em] text-subtle normal-case">
            Optional
          </span>
        ) : null}
      </label>

      {children}

      {error ? (
        <p
          id={ids.error}
          className="flex items-start gap-1.5 text-xs leading-5 font-semibold text-danger"
        >
          <AlertCircle
            aria-hidden="true"
            className="mt-0.5 size-3.5 shrink-0"
          />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p id={ids.hint} className="text-xs leading-5 text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
