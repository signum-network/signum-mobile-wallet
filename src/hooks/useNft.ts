import {eq} from "drizzle-orm";
import {useQuery} from "@tanstack/react-query";
import {nfts} from "@/db/schema";
import {useDatabase} from "@/hooks/useDatabase";
import {useLedgerService} from "@/hooks/useLedgerService";
import {useNodeHostStore} from "@/hooks/useNodeHostStore";
import {ipfsGatewayStore} from "@/states/ipfsGatewayStore";
import {loadNft} from "@/utils/nft/loadNft";
import {resolveNft} from "@/utils/nft/nftCache";
import {toIpfsUrl} from "@/utils/toIpsUrl";

/**
 * Name and thumbnail of an NFT. They are stored on the phone once they were loaded.
 */
export const useNft = (nftId: string) => {
    const db = useDatabase();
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
                load: (id) => loadNft(() => ledgerService!.nft.fetchDescription(id), gateways),
            }),
        enabled: Boolean(ledgerService),
        staleTime: ({state}) => (state.data?.name && state.data.imageCid ? Infinity : 0),
    });

    return {
        name: data?.name ?? null,
        image: toIpfsUrl(data?.imageCid),
        isLoading,
    };
};
