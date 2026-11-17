import { useEffect, useState } from "react";

import type { PerDiemRate } from "@/types/domain";

import { perDiemApi } from "../api/perDiemApi";

/** Dienpinigių normos; null — dar kraunama arba nepavyko įkelti. */
export function usePerDiemRates() {
  const [rates, setRates] = useState<PerDiemRate[] | null>(null);

  useEffect(() => {
    let active = true;
    perDiemApi
      .list()
      .then((r) => active && setRates(r))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  return rates;
}
