import { useQuery } from "@tanstack/react-query";
import { useLedgerService } from "@/hooks/useLedgerService";
import { useNodeHostStore } from "@/hooks/useNodeHostStore";
import { useWalletAccount } from "@/hooks/useWalletAccount";
import { PUBLIC_SIGNUM_FETCH_ACCOUNT_DATA_INTERVAL } from "@/types/constants";

/** Current and upcoming recipient of the mining rewards of the active account */
export const useRewardAssignment = () => {
  const { ledgerService } = useLedgerService();
  const { accountId } = useWalletAccount();
  const { currentNetwork, isActiveNodeSynced } = useNodeHostStore();

  const { data, isError, refetch } = useQuery({
    queryKey: ["fetchRewardAssignment", accountId, currentNetwork],
    queryFn: () => {
      if (!ledgerService) throw new Error("No ledger service");
      return ledgerService.account.with(accountId).fetchRewardAssignment();
    },
    refetchInterval: PUBLIC_SIGNUM_FETCH_ACCOUNT_DATA_INTERVAL,
    enabled: isActiveNodeSynced && !!ledgerService && !!accountId,
  });

  return { assignment: data, isError: isError && !data, refetch };
};
