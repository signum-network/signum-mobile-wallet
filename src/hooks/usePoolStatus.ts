import { useQuery } from "@tanstack/react-query";
import type { Pool } from "@/types/pool";
import { poolStatusQuery } from "@/utils/pool/poolStatusQuery";

export const usePoolStatus = (pool: Pool) => useQuery(poolStatusQuery(pool)).data;
