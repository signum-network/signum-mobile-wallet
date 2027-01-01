export interface NftPreview {
    name: string | null;
    imageCid: string | null;
}

export interface CompleteNftPreview extends NftPreview {
    name: string;
    imageCid: string;
}

interface Deps {
    read: (nftId: string) => Promise<CompleteNftPreview | undefined>;
    write: (nftId: string, nft: CompleteNftPreview) => Promise<void>;
    load: (nftId: string) => Promise<NftPreview>;
}

const isComplete = (nft: NftPreview): nft is CompleteNftPreview => Boolean(nft.name && nft.imageCid);

/**
 * Name and image of an NFT never change, so they are loaded only once.
 * Incomplete ones are not stored, as the missing part may be available next time.
 */
export async function resolveNft(nftId: string, {read, write, load}: Deps): Promise<NftPreview> {
    const stored = await read(nftId).catch(() => undefined);
    if (stored) return stored;

    const nft = await load(nftId);
    if (isComplete(nft)) {
        await write(nftId, nft).catch((e) => console.warn("Storing NFT failed", e));
    }
    return nft;
}
