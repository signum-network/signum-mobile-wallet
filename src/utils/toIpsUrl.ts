/**
 * Creates a gateway independent uri. Use IpfsImage or fetchIpfsJson to load it.
 */
export function toIpfsUrl(cid?: string | null) {
    return cid ? `ipfs://${cid}` : null;
}
