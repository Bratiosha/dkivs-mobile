import {
  Controller,
  type Control,
  type FieldValues,
  type Path,
} from "react-hook-form";

import { SelectField, type SelectFieldProps } from "@/components/ui";

interface FormSelectFieldProps<T extends FieldValues> extends Omit<
  SelectFieldProps,
  "value" | "onChange" | "error"
> {
  control: Control<T>;
  name: Path<T>;
}

/** SelectField, sujungtas su react-hook-form. */
export function FormSelectField<T extends FieldValues>({
  control,
  name,
  ...props
}: FormSelectFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { value, onChange }, fieldState: { error } }) => (
        <SelectField
          value={value ?? ""}
          onChange={onChange}
          error={error?.message}
          {...props}
        />
      )}
    />
  );
}
