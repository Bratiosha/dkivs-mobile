import {
  Controller,
  type Control,
  type FieldValues,
  type Path,
} from "react-hook-form";

import { TextField, type TextFieldProps } from "@/components/ui";

interface FormTextFieldProps<T extends FieldValues> extends Omit<
  TextFieldProps,
  "value" | "onChangeText" | "error"
> {
  control: Control<T>;
  name: Path<T>;
}

/** TextField, sujungtas su react-hook-form: reikšmė, validacija ir klaidos. */
export function FormTextField<T extends FieldValues>({
  control,
  name,
  ...props
}: FormTextFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({
        field: { value, onChange, onBlur, ref },
        fieldState: { error },
      }) => (
        <TextField
          ref={ref}
          value={value ?? ""}
          onChangeText={onChange}
          onBlur={onBlur}
          error={error?.message}
          {...props}
        />
      )}
    />
  );
}
