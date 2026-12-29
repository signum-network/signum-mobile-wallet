import {useMemo} from "react";
import {useQuery} from "@tanstack/react-query";
import {useLedgerService} from "@/hooks/useLedgerService";
import {useNodeHostStore} from "@/hooks/useNodeHostStore";
import {getNftSale} from "@/utils/nft/getNftSale";
import {getHeightQuery, getNftContractQuery} from "@/utils/nft/nftQueries";

/**
 * Whether an NFT is for sale, and its current price. Undefined as long as this is unknown.
 */
export const useNftSale = (nftId: string) => {
    const {ledgerService} = useLedgerService();
    const {currentNetwork} = useNodeHostStore();
    const {data: contract} = useQuery(getNftContractQuery(ledgerService?.nft, currentNetwork, nftId));
    const {data: height} = useQuery(getHeightQuery(ledgerService?.nft, currentNetwork));

    return useMemo(
        () => (contract && height ? getNftSale(contract.machineData, height) : undefined),
        [contract, height]
    );
};
