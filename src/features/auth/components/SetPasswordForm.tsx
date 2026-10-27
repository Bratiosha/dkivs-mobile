import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { View } from "react-native";

import { FormTextField } from "@/components/form/FormTextField";
import { Alert, Button } from "@/components/ui";
import { getErrorMessage } from "@/lib/errors";

import {
  changePasswordSchema,
  setPasswordSchema,
  type SetPasswordFormValues,
} from "../schemas";
import { useAuthStore } from "../store";

interface SetPasswordFormProps {
  /** Profilyje — prieš keičiant prašoma dabartinio slaptažodžio. */
  requireCurrentPassword?: boolean;
  onSuccess?: () => void;
}

/** Naujo slaptažodžio nustatymas: vietoj laikinojo arba profilyje. */
export function SetPasswordForm({
  requireCurrentPassword = false,
  onSuccess,
}: SetPasswordFormProps) {
  const changePassword = useAuthStore((s) => s.changePassword);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<SetPasswordFormValues>({
    resolver: zodResolver(
      requireCurrentPassword ? changePasswordSchema : setPasswordSchema,
    ),
    defaultValues: { currentPassword: "", password: "", confirmPassword: "" },
  });

  const onSubmit = handleSubmit(async ({ currentPassword, password }) => {
    setServerError(null);
    try {
      await changePassword(
        password,
        requireCurrentPassword ? currentPassword : undefined,
      );
      // Po laikinojo slaptažodžio navigacija vyksta automatiškai
      // (Stack.Protected root layout'e).
      onSuccess?.();
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  });

  return (
    <View className="gap-4">
      {serverError && <Alert message={serverError} />}

      {requireCurrentPassword && (
        <FormTextField
          control={control}
          name="currentPassword"
          label="Dabartinis slaptažodis"
          placeholder="••••••••"
          icon="lock-closed-outline"
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="next"
        />
      )}
      <FormTextField
        control={control}
        name="password"
        label="Naujas slaptažodis"
        placeholder="Bent 8 simboliai"
        hint="Bent 8 simboliai, viena didžioji raidė ir skaitmuo."
        icon="lock-closed-outline"
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
      />
      <FormTextField
        control={control}
        name="confirmPassword"
        label="Pakartokite slaptažodį"
        placeholder="••••••••"
        icon="lock-closed-outline"
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={() => onSubmit()}
      />

      <Button
        title="Išsaugoti slaptažodį"
        loading={isSubmitting}
        onPress={() => onSubmit()}
        className="mt-2"
      />
    </View>
  );
}
