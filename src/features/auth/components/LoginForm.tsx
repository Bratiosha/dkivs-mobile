import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { View } from "react-native";

import { FormTextField } from "@/components/form/FormTextField";
import { Alert, Button } from "@/components/ui";
import { getErrorMessage } from "@/lib/errors";

import { loginSchema, type LoginFormValues } from "../schemas";
import { useAuthStore } from "../store";

export function LoginForm() {
  const login = useAuthStore((s) => s.login);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      await login(values);
      // Navigacija vyksta automatiškai: Stack.Protected root layout'e.
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  });

  return (
    <View className="gap-4">
      {serverError && <Alert message={serverError} />}

      <FormTextField
        control={control}
        name="email"
        label="Darbo el. paštas"
        placeholder="vardas@imone.lt"
        icon="mail-outline"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
      />
      <FormTextField
        control={control}
        name="password"
        label="Slaptažodis"
        placeholder="••••••••"
        icon="lock-closed-outline"
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={() => onSubmit()}
      />

      <Button
        title="Prisijungti"
        loading={isSubmitting}
        onPress={() => onSubmit()}
        className="mt-2"
      />
    </View>
  );
}
