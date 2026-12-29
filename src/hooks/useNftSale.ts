import {useMemo} from "react";
import {useQuery} from "@tanstack/react-query";
import {useLedgerService} from "@/hooks/useLedgerService";
import {useNodeHostStore} from "@/hooks/useNodeHostStore";
import {getLastSalePrice, getNftSale} from "@/utils/nft/getNftSale";
import {getHeightQuery, getNftContractQuery} from "@/utils/nft/nftQueries";

/**
 * Whether an NFT is for sale, its current price, and what it was sold for the last time.
 * The sale is undefined as long as it is unknown.
 */
export const useNftSale = (nftId: string) => {
    const {ledgerService} = useLedgerService();
    const {currentNetwork} = useNodeHostStore();
    const {data: contract} = useQuery(getNftContractQuery(ledgerService?.nft, currentNetwork, nftId));
    const {data: height} = useQuery(getHeightQuery(ledgerService?.nft, currentNetwork));

    return useMemo(
        () => ({
            sale: contract && height ? getNftSale(contract.machineData, height) : undefined,
            lastSalePlanck: contract ? getLastSalePrice(contract.machineData) : null,
        }),
        [contract, height]
    );
};
