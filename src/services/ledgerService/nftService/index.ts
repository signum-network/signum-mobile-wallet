import {
    PUBLIC_NFT_LIST_LIMIT,
    PUBLIC_NFT_REGISTRY_MAINNET_ID,
    PUBLIC_NFT_REGISTRY_TESTNET_ID,
} from "@/types/constants";
import {LedgerSubService} from "../ledgerSubService";
import {handleError} from "../handleError";

// First key of the registry's map with the number of NFTs per owner
const COUNT_MAP = "2";
const OWNED = "1";

export interface OwnedNfts {
    nftIds: string[]; // The most recently registered ones, limited by PUBLIC_NFT_LIST_LIMIT
    total: number;
}

export class NftService extends LedgerSubService {
    /**
     * Reads the NFTs of an account from the ownership registry contract.
     * The registry lags a few minutes behind the NFT contracts.
     */
    fetchOwnedNfts(accountId: string, isTestnet: boolean): Promise<OwnedNfts> {
        return handleError<OwnedNfts>(async () => {
            const {service} = this.context.ledger;
            const at = isTestnet ? PUBLIC_NFT_REGISTRY_TESTNET_ID : PUBLIC_NFT_REGISTRY_MAINNET_ID;

            const [{keyValues}, {value}] = await Promise.all([
                // Queried directly, as SignumJS supports neither value filter nor paging here
                service.query<{ keyValues: { key2: string; value: string }[] }>("getATMapValues", {
                    at,
                    key1: accountId,
                    value: OWNED,
                    firstIndex: 0,
                    lastIndex: PUBLIC_NFT_LIST_LIMIT - 1,
                }),
                service.query<{ value: string }>("getATMapValue", {at, key1: COUNT_MAP, key2: accountId}),
            ]);

            const nftIds = keyValues.filter((entry) => entry.value === OWNED).map(({key2}) => key2);
            return {nftIds, total: Math.max(Number(value) || 0, nftIds.length)};
        });
    }

    fetchDescription(nftId: string) {
        return handleError<string>(async () => {
            const {description} = await this.context.ledger.contract.getContract(nftId);
            return description;
        });
    }
}
