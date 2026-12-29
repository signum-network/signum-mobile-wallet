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

export interface NftContract {
    description: string;
    machineData: string;
}

export class NftService extends LedgerSubService {
    /**
     * Reads the NFTs of an account from the ownership registry contract.
     * The registry lags a few minutes behind the NFT contracts.
     * Rejects if the node is not synced: it may not know the registry yet, and would report no NFTs at all.
     */
    fetchOwnedNfts(accountId: string, isTestnet: boolean): Promise<OwnedNfts> {
        return handleError<OwnedNfts>(async () => {
            const {service, network} = this.context.ledger;
            const at = isTestnet ? PUBLIC_NFT_REGISTRY_TESTNET_ID : PUBLIC_NFT_REGISTRY_MAINNET_ID;

            const [{numberOfBlocks, lastBlockchainFeederHeight}, {keyValues}, {value}] = await Promise.all([
                network.getBlockchainStatus(),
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

            if (lastBlockchainFeederHeight - numberOfBlocks > 1) {
                throw new Error("Node is not synced");
            }

            const nftIds = keyValues.filter((entry) => entry.value === OWNED).map(({key2}) => key2);
            return {nftIds, total: Math.max(Number(value) || 0, nftIds.length)};
        });
    }

    /**
     * The description holds the metadata, and the memory the sale state. See parseNftDescription and getNftSale.
     */
    fetchNftContract(nftId: string) {
        return handleError<NftContract>(async () => {
            const {description, machineData} = await this.context.ledger.contract.getContract(nftId);
            return {description, machineData};
        });
    }

    fetchHeight() {
        return handleError<number>(async () => {
            const {numberOfBlocks} = await this.context.ledger.network.getBlockchainStatus();
            return numberOfBlocks;
        });
    }
}
