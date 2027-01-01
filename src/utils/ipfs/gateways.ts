const CID_PATTERN = /^[A-Za-z0-9]{46,}$/;
const PATH_SEGMENT_PATTERN = /^[\w.-]+$/;

/**
 * Brings a gateway url into the form "https://host/ipfs", without trailing slash.
 * @returns null if it is not a usable https url
 */
export function normalizeGateway(input: string): string | null {
    try {
        const {protocol, host, pathname, username, password} = new URL(input.trim());
        if (protocol !== "https:" || !host || username || password) return null;
        const path = pathname.replace(/\/+$/, "");
        return `https://${host}${path.endsWith("/ipfs") ? path : `${path}/ipfs`}`;
    } catch {
        return null;
    }
}

/**
 * Resolves an "ipfs://<cid>[/path]" uri to one url per gateway, in the order to be tried.
 * CIDs usually come from the blockchain and cannot be trusted. Anything unexpected gives an empty list.
 */
export function getIpfsCandidates(uri: string | null | undefined, gateways: string[]): string[] {
    if (!uri?.startsWith("ipfs://")) return [];

    const reference = uri.slice("ipfs://".length);
    const [cid, ...path] = reference.split("/");
    const isValid =
        CID_PATTERN.test(cid) &&
        path.every((segment) => PATH_SEGMENT_PATTERN.test(segment) && segment !== "." && segment !== "..");

    return isValid ? gateways.map((gateway) => `${gateway}/${reference}`) : [];
}
