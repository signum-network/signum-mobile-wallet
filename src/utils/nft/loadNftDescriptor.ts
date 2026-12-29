import {fetchNftDescriptor, parseNftDescriptor} from "./fetchNftDescriptor";

interface Cache {
    read: (cid: string) => Promise<string | undefined>;
    write: (cid: string, content: string) => Promise<void>;
}

/**
 * The content behind a CID never changes, so a document is downloaded only once
 */
export async function loadNftDescriptor(cid: string, gateways: string[], {read, write}: Cache) {
    try {
        const stored = await read(cid);
        if (stored) return await parseNftDescriptor(JSON.parse(stored));
    } catch {
        // unusable, so it is downloaded again
    }

    const descriptor = await fetchNftDescriptor(cid, gateways);
    await write(cid, JSON.stringify(descriptor)).catch((e) => console.warn("Storing NFT descriptor failed", e));
    return descriptor;
}
