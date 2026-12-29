import {queryOptions} from "@tanstack/react-query";
import type {NftService} from "@/services/ledgerService/nftService";

// Prices change with a new block only, which takes four minutes on average
const REFETCH_INTERVAL = 240_000;
const STALE_TIME = 120_000;

/**
 * Metadata and price are read from the same contract. Sharing the request matters, as
 * Android sends only five requests at once to a node, and all others have to wait.
 */
export const getNftContractQuery = (
    service: Pick<NftService, "fetchNftContract"> | undefined,
    network: string,
    nftId: string
) =>
    queryOptions({
        queryKey: ["fetchNftContract", nftId, network],
        queryFn: () => service!.fetchNftContract(nftId),
        enabled: Boolean(service),
        refetchInterval: REFETCH_INTERVAL,
        staleTime: STALE_TIME,
    });

/** Needed for the price of auctions, and the same for all NFTs */
export const getHeightQuery = (service: Pick<NftService, "fetchHeight"> | undefined, network: string) =>
    queryOptions({
        queryKey: ["fetchHeight", network],
        queryFn: () => service!.fetchHeight(),
        enabled: Boolean(service),
        refetchInterval: REFETCH_INTERVAL,
        staleTime: STALE_TIME,
    });
