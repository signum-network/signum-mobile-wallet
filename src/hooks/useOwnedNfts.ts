import {useQuery, useQueryClient} from "@tanstack/react-query";
import {useLedgerService} from "@/hooks/useLedgerService";
import {useNodeHostStore} from "@/hooks/useNodeHostStore";
import {useWalletAccount} from "@/hooks/useWalletAccount";
import {getOwnedNftsStatus} from "@/utils/nft/getOwnedNftsStatus";

/**
 * The NFTs of the selected account, according to the ownership registry
 */
export const useOwnedNfts = () => {
    const queryClient = useQueryClient();
    const {ledgerService} = useLedgerService();
    const {accountId} = useWalletAccount();
    const {isActiveNodeSynced, isTestnet, currentNetwork} = useNodeHostStore();

    const {data, isError, fetchStatus, refetch} = useQuery({
        queryKey: ["fetchOwnedNfts", accountId, currentNetwork],
        queryFn: () => ledgerService!.nft.fetchOwnedNfts(accountId, isTestnet),
        // A node that lags behind may not know the registry yet, and would report no NFTs at all
        enabled: isActiveNodeSynced && Boolean(ledgerService && accountId),
        refetchInterval: 120_000,
        staleTime: 120_000,
    });

    const retry = () => {
        // Starts the request above by itself, if the node turns out to be synced again
        void queryClient.refetchQueries({queryKey: ["fetchBlockchainStatus"]});
        if (isActiveNodeSynced) void refetch();
    };

    return {
        status: getOwnedNftsStatus({
            hasData: Boolean(data),
            isError: isError && fetchStatus !== "fetching",
            isPaused: fetchStatus === "paused",
            isNodeSynced: isActiveNodeSynced,
        }),
        nftIds: data?.nftIds ?? [],
        total: data?.total ?? 0,
        retry,
    };
};
