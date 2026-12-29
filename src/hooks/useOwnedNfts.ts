import {useEffect} from "react";
import {useQuery} from "@tanstack/react-query";
import {useLedgerService} from "@/hooks/useLedgerService";
import {useNodeHostStore} from "@/hooks/useNodeHostStore";
import {useWalletAccount} from "@/hooks/useWalletAccount";
import {getOwnedNftsKey, ownedNftsStore} from "@/states/ownedNftsStore";
import {getOwnedNftsStatus} from "@/utils/nft/getOwnedNftsStatus";

/**
 * The NFTs of the selected account, according to the ownership registry.
 * Starts with the last known ones, until the node has answered.
 */
export const useOwnedNfts = () => {
    const {ledgerService} = useLedgerService();
    const {accountId} = useWalletAccount();
    const {isTestnet, currentNetwork} = useNodeHostStore();

    const key = getOwnedNftsKey(accountId, currentNetwork);
    const known = ownedNftsStore((state) => state.lists[key]);

    const {data: fresh, isError, fetchStatus, refetch} = useQuery({
        queryKey: ["fetchOwnedNfts", accountId, currentNetwork],
        queryFn: () => ledgerService!.nft.fetchOwnedNfts(accountId, isTestnet),
        enabled: Boolean(ledgerService && accountId),
        refetchInterval: 120_000,
        staleTime: 120_000,
    });

    useEffect(() => {
        if (fresh) ownedNftsStore.getState().remember(key, fresh);
    }, [key, fresh]);

    const data = fresh ?? known;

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
