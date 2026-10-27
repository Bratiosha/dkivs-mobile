import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { useSession } from "@/features/auth";
import { getErrorMessage } from "@/lib/errors";

import { employeesApi } from "../api/employeesApi";
import type { Employee } from "../types";

/**
 * Darbuotojų sąrašas: admin — visa įmonė, vadovas — savo padalinys.
 * Atnaujinamas grįžus į ekraną (pvz. sukūrus ar pakeitus darbuotoją).
 */
export function useEmployees() {
  const { user } = useSession();
  const departmentId = user.role === "admin" ? undefined : user.departmentId;
  const [employees, setEmployees] = useState<Employee[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setEmployees(await employeesApi.list(departmentId));
      setError(null);
    } catch (e) {
      setError(getErrorMessage(e));
    }
  }, [departmentId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return { employees, error, refreshing, refresh };
}

/** Vienas darbuotojas pagal id. */
export function useEmployee(id: string) {
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setEmployee(await employeesApi.get(id));
      setError(null);
    } catch (e) {
      setError(getErrorMessage(e));
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return { employee, error, reload };
}
