export interface NftDescription {
    name: string | null;
    imageCid: string | null;
    descriptorCid: string | null; // CID of the JSON document with the full metadata
}

const asText = (value: unknown) => (typeof value === "string" && value.trim()) || null;

/**
 * Reads the metadata from the description of an NFT contract.
 * Older NFTs have neither name nor image there, but only refer to the descriptor.
 */
export function parseNftDescription(description?: string): NftDescription {
    let json: any = null;
    try {
        json = JSON.parse(description ?? "");
    } catch {
        // not an NFT description
    }

    const avatar = json?.av;
    return {
        name: asText(json?.nm),
        imageCid: avatar && typeof avatar === "object" ? asText(Object.keys(avatar)[0]) : null,
        descriptorCid: asText(json?.descriptor),
    };
}
