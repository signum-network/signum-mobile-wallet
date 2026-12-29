import {eq} from "drizzle-orm";
import {useQuery, useQueryClient} from "@tanstack/react-query";
import {nfts} from "@/db/schema";
import {useDatabase} from "@/hooks/useDatabase";
import {useIpfsDocumentCache} from "@/hooks/useIpfsDocumentCache";
import {useLedgerService} from "@/hooks/useLedgerService";
import {useNodeHostStore} from "@/hooks/useNodeHostStore";
import {ipfsGatewayStore} from "@/states/ipfsGatewayStore";
import {loadNft} from "@/utils/nft/loadNft";
import {loadNftDescriptor} from "@/utils/nft/loadNftDescriptor";
import {parseNftDescription} from "@/utils/nft/parseNftDescription";
import {getNftContractQuery} from "@/utils/nft/nftQueries";
import {resolveNft} from "@/utils/nft/nftCache";
import {toIpfsUrl} from "@/utils/toIpsUrl";

/**
 * Name and thumbnail of an NFT. They are stored on the phone once they were loaded.
 */
export const useNft = (nftId: string) => {
    const db = useDatabase();
    const cache = useIpfsDocumentCache();
    const queryClient = useQueryClient();
    const {ledgerService} = useLedgerService();
    const {currentNetwork} = useNodeHostStore();
    const gateways = ipfsGatewayStore((state) => state.gateways);

    const {data, isLoading} = useQuery({
        // Another gateway may deliver what was missing before
        queryKey: ["fetchNft", nftId, currentNetwork, gateways],
        queryFn: () =>
            resolveNft(nftId, {
                read: async (id) => (await db.select().from(nfts).where(eq(nfts.id, id)))[0],
                write: async (id, nft) => {
                    await db.insert(nfts).values({id, ...nft}).onConflictDoNothing();
                },
                load: (id) =>
                    loadNft(async () => {
                        const query = getNftContractQuery(ledgerService!.nft, currentNetwork, id);
                        return (await queryClient.fetchQuery(query)).description;
                    }, (cid) => loadNftDescriptor(cid, gateways, cache)),
            }),
        enabled: Boolean(ledgerService),
        staleTime: ({state}) => (state.data?.name && state.data.imageCid ? Infinity : 0),
    });

    // The contract answers long before IPFS, which may be needed for the image
    const {data: contract} = useQuery(getNftContractQuery(ledgerService?.nft, currentNetwork, nftId));

    return {
        name: data?.name ?? parseNftDescription(contract?.description).name,
        image: toIpfsUrl(data?.imageCid),
        isLoading,
    };
};
