import * as React from "react";
import { CalendarDays } from "lucide-react";

import { Field, fieldDescribedBy } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export interface DatePickerProps
  extends Omit<React.ComponentProps<"input">, "type"> {
  id: string;
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  optional?: boolean;
  containerClassName?: string;
}

export function DatePicker({
  id,
  label,
  hint,
  error,
  optional,
  containerClassName,
  className,
  ...props
}: DatePickerProps) {
  const { "aria-describedby": externalDescribedBy, ...inputProps } = props;
  const describedBy =
    [fieldDescribedBy(id, error, hint), externalDescribedBy]
      .filter(Boolean)
      .join(" ") || undefined;
  const input = (
    <div className="relative">
      <CalendarDays
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-subtle"
      />
      <Input
        id={id}
        type="date"
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={describedBy}
        className={["pl-11", className].filter(Boolean).join(" ")}
        {...inputProps}
      />
    </div>
  );

  if (!label) {
    return <div className={containerClassName}>{input}</div>;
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
      {input}
    </Field>
  );
}
