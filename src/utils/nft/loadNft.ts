import type {fetchNftDescriptor} from "./fetchNftDescriptor";
import type {NftPreview} from "./nftCache";
import {parseNftDescription} from "./parseNftDescription";

/**
 * Loads name and thumbnail of an NFT from its contract. Only what is missing there comes from IPFS.
 */
export async function loadNft(
    fetchDescription: () => Promise<string>,
    loadDescriptor: (cid: string) => ReturnType<typeof fetchNftDescriptor>
): Promise<NftPreview> {
    const {name, imageCid, descriptorCid} = parseNftDescription(await fetchDescription());
    if ((name && imageCid) || !descriptorCid) return {name, imageCid};

    try {
        const {name: fullName, media} = await loadDescriptor(descriptorCid);
        return {
            name: name ?? fullName,
            imageCid: imageCid ?? media?.find(({thumb}) => thumb)?.thumb ?? null,
        };
    } catch {
        return {name, imageCid};
    }
}
