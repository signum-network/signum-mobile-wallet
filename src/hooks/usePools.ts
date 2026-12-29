import { useQuery } from "@tanstack/react-query";
import { useNodeHostStore } from "@/hooks/useNodeHostStore";
import { PUBLIC_SIGNUM_PUBLIC_RESOURCES_URL } from "@/types/constants";
import { parsePools } from "@/utils/pool/pools";

/** Public pools of the current network */
export const usePools = () => {
  const { currentNetwork } = useNodeHostStore();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["fetchPools", currentNetwork],
    queryFn: async () => {
      const response = await fetch(
        `${PUBLIC_SIGNUM_PUBLIC_RESOURCES_URL}/pools.json`
      );
      if (!response.ok) {
        throw new Error(`Failed to load pool list (${response.status})`);
      }
      return parsePools(await response.json(), currentNetwork);
    },
    staleTime: 60 * 60_000,
  });

  return { pools: data, isLoading, isError: isError && !data, refetch };
};
