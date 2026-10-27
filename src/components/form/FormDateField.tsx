import {
  Controller,
  type Control,
  type FieldValues,
  type Path,
} from "react-hook-form";

import { DateField, type DateFieldProps } from "@/components/ui";

interface FormDateFieldProps<T extends FieldValues> extends Omit<
  DateFieldProps,
  "value" | "onChange" | "error"
> {
  control: Control<T>;
  name: Path<T>;
}

/** DateField, sujungtas su react-hook-form. */
export function FormDateField<T extends FieldValues>({
  control,
  name,
  ...props
}: FormDateFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { value, onChange }, fieldState: { error } }) => (
        <DateField
          value={value ?? ""}
          onChange={onChange}
          error={error?.message}
          {...props}
        />
      )}
    />
  );
}
