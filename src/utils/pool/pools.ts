import {PUBLIC_BURN_ACCOUNT_ID} from "@/types/constants";
import type {networks} from "@/types/networks";
import type {MiningTarget, Pool, TargetIssue} from "@/types/pool";

const ACCOUNT_ID = /^[1-9]\d{0,19}$/;
// the node reports only zeros for smart contracts, as nobody holds a key for them
const NO_PUBLIC_KEY = /^0*$/;

const isPublicUrl = (url: unknown): url is string => {
    if (typeof url !== "string") return false;
    try {
        const {protocol, hostname} = new URL(url);
        return /^https?:$/.test(protocol) && hostname !== "localhost";
    } catch {
        return false;
    }
};

const isText = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";

/**
 * Reads the pools one can join from the public pool list. Broken entries are skipped.
 */
export function parsePools(data: unknown, network: networks): Pool[] {
    const entries = (data as Record<string, unknown> | null)?.[network];
    if (!Array.isArray(entries)) {
        throw new Error("Invalid pool list");
    }
    return entries.flatMap((entry) => {
        const {id, name, url, accountId, enabled} = entry ?? {};
        const isJoinable = enabled === true
            && isText(id)
            && isText(name)
            && isPublicUrl(url)
            && typeof accountId === "string"
            && ACCOUNT_ID.test(accountId);
        return isJoinable ? [{id, name, url, accountId}] : [];
    });
}

export function toMiningTarget(ownAccountId: string, recipientId: string, pools: Pool[]): MiningTarget {
    // the node reports the account itself, if there is no other recipient
    if (recipientId === ownAccountId) return {kind: "solo"};
    const pool = pools.find(({accountId}) => accountId === recipientId);
    return pool ? {kind: "pool", pool} : {kind: "account", accountId: recipientId};
}

/**
 * Reason why the mining rewards cannot be assigned to an account
 */
export function getTargetIssue(
    target: {accountId: string; publicKey?: string},
    currentRecipientId: string
): TargetIssue | null {
    if (target.accountId === PUBLIC_BURN_ACCOUNT_ID) return "burn";
    if (target.accountId === currentRecipientId) return "current";
    return NO_PUBLIC_KEY.test(target.publicKey ?? "") ? "noPublicKey" : null;
}
