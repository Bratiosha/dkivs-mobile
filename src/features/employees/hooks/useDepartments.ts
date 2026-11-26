import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { getErrorMessage } from "@/lib/errors";
import type { Department } from "@/types/domain";

import { employeesApi } from "../api/employeesApi";

export interface DepartmentStats extends Department {
  employeeCount: number;
  /** Padalinio vadovų vardai */
  managers: string[];
}

/** Įmonės padaliniai su darbuotojų skaičiumi ir vadovais (F-18). */
export function useDepartments() {
  const [departments, setDepartments] = useState<DepartmentStats[] | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const [deps, employees] = await Promise.all([
        employeesApi.listDepartments(),
        employeesApi.list(),
      ]);
      setDepartments(
        deps.map((d) => {
          const members = employees.filter((e) => e.departmentId === d.id);
          return {
            ...d,
            employeeCount: members.length,
            managers: members
              .filter((e) => e.role === "manager" && e.status === "active")
              .map((e) => `${e.firstName} ${e.lastName}`),
          };
        }),
      );
      setError(null);
    } catch (e) {
      setError(getErrorMessage(e));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return { departments, error, reload };
}
