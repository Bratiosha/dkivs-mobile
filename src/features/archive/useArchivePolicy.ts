import { useEffect, useState } from "react";

import { archiveApi, DEFAULT_POLICY, type ArchivePolicy } from "./api";

export function useArchivePolicy(organizationId: string) {
  const [policy, setPolicy] = useState<ArchivePolicy>(DEFAULT_POLICY);
  useEffect(() => {
    archiveApi
      .getPolicy(organizationId)
      .then(setPolicy)
      .catch(() => undefined);
  }, [organizationId]);
  return policy;
}
