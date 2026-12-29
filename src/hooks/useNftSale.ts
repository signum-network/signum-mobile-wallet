import {useQuery} from "@tanstack/react-query";
import {useLedgerService} from "@/hooks/useLedgerService";
import {useNodeHostStore} from "@/hooks/useNodeHostStore";

/**
 * Whether an NFT is for sale, and its current price. Undefined as long as this is unknown.
 */
export const useNftSale = (nftId: string) => {
    const {ledgerService} = useLedgerService();
    const {currentNetwork} = useNodeHostStore();

    const {data} = useQuery({
        queryKey: ["fetchNftSale", nftId, currentNetwork],
        queryFn: () => ledgerService!.nft.fetchSale(nftId),
        enabled: Boolean(ledgerService),
        // Prices change with a new block only, which takes four minutes on average
        refetchInterval: 240_000,
        staleTime: 120_000,
    });

    return data;
};
