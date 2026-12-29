import { useQuery } from "@tanstack/react-query";
import type { Pool } from "@/types/pool";
import { fetchPoolStatus } from "@/utils/pool/fetchPoolStatus";

export const usePoolStatus = (pool: Pool) =>
  useQuery({
    queryKey: ["fetchPoolStatus", pool.accountId, pool.url],
    queryFn: () => fetchPoolStatus(pool),
    staleTime: 60_000,
  }).data;
