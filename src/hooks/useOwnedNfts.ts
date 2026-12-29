import {useQuery} from "@tanstack/react-query";
import {useLedgerService} from "@/hooks/useLedgerService";
import {useNodeHostStore} from "@/hooks/useNodeHostStore";
import {useWalletAccount} from "@/hooks/useWalletAccount";
import {getOwnedNftsStatus} from "@/utils/nft/getOwnedNftsStatus";

/**
 * The NFTs of the selected account, according to the ownership registry
 */
export const useOwnedNfts = () => {
    const {ledgerService} = useLedgerService();
    const {accountId} = useWalletAccount();
    const {isTestnet, currentNetwork} = useNodeHostStore();

    const {data, isError, fetchStatus, refetch} = useQuery({
        queryKey: ["fetchOwnedNfts", accountId, currentNetwork],
        queryFn: () => ledgerService!.nft.fetchOwnedNfts(accountId, isTestnet),
        enabled: Boolean(ledgerService && accountId),
        refetchInterval: 120_000,
        staleTime: 120_000,
    });

    const retry = () => {
        // Without a node, the request starts by itself as soon as one was selected
        if (ledgerService) void refetch();
    };

    return {
        status: getOwnedNftsStatus({
            hasData: Boolean(data),
            isError: isError && fetchStatus !== "fetching",
            isPaused: fetchStatus === "paused",
            hasNode: Boolean(ledgerService),
        }),
        nftIds: data?.nftIds ?? [],
        total: data?.total ?? 0,
        retry,
    };
};
