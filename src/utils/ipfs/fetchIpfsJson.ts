import {PUBLIC_IPFS_GATEWAY_TIMEOUT} from "@/types/constants";
import {getIpfsCandidates} from "./gateways";

async function fetchJson(url: string): Promise<unknown> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), PUBLIC_IPFS_GATEWAY_TIMEOUT);
    try {
        const response = await fetch(url, {
            headers: {
                "Accept": "application/json",
                "User-Agent": "Mozilla/5.0 (compatible; SignumWallet/1.0)",
            },
            signal: controller.signal,
        });
        if (!response.ok) {
            throw new Error(`IPFS gateway responded with status ${response.status}`);
        }
        return await response.json();
    } finally {
        clearTimeout(timeoutId);
    }
}

/**
 * Loads a JSON document from the first gateway that delivers it
 */
export async function fetchIpfsJson(uri: string, gateways: string[]): Promise<unknown> {
    let lastError: unknown = new Error(`Invalid IPFS uri: ${uri}`);
    for (const url of getIpfsCandidates(uri, gateways)) {
        try {
            return await fetchJson(url);
        } catch (error) {
            lastError = error;
        }
    }
    throw lastError;
}
