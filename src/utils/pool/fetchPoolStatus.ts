import {PUBLIC_POOL_STATUS_TIMEOUT} from "@/types/constants";
import type {Pool, PoolStatus} from "@/types/pool";

// pools report their fee as a fraction in this range
const isFee = (fee: unknown): fee is number => typeof fee === "number" && fee >= -0.1 && fee <= 1;

/**
 * Asks the server of a pool for its configuration, which proves that the pool is live.
 */
export async function fetchPoolStatus({url, accountId}: Pool): Promise<PoolStatus> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), PUBLIC_POOL_STATUS_TIMEOUT);
    try {
        const response = await fetch(`${url.replace(/\/+$/, "")}/api/getConfig`, {
            headers: {"Accept": "application/json"},
            signal: controller.signal,
        });
        if (!response.ok) {
            throw new Error(`Pool responded with status ${response.status}`);
        }
        const {poolAccount, poolFeePercentage} = await response.json();
        if (poolAccount !== accountId) {
            return {state: "unknown", feePercent: null};
        }
        return {
            state: "live",
            feePercent: isFee(poolFeePercentage) ? Math.round(poolFeePercentage * 10_000) / 100 : null,
        };
    } catch {
        // the platforms block plain http, so a failure says nothing about the pool
        return {state: url.startsWith("https:") ? "offline" : "unknown", feePercent: null};
    } finally {
        clearTimeout(timeoutId);
    }
}
