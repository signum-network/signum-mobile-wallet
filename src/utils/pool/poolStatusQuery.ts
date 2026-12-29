import {queryOptions} from "@tanstack/react-query";
import type {Pool} from "@/types/pool";
import {fetchPoolStatus} from "./fetchPoolStatus";

const REFRESH_INTERVAL = 60_000;

export const poolStatusQuery = (pool: Pool) =>
    queryOptions({
        queryKey: ["fetchPoolStatus", pool.accountId, pool.url],
        queryFn: () => fetchPoolStatus(pool),
        staleTime: REFRESH_INTERVAL,
        refetchInterval: REFRESH_INTERVAL,
    });
