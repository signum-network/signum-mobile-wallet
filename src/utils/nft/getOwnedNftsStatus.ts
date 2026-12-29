interface State {
    hasData: boolean;
    isError: boolean;
    isPaused: boolean; // The phone is offline, so the request waits
    isNodeSynced: boolean;
}

/**
 * An account must never seem to own no NFTs, just because they could not be loaded.
 */
export function getOwnedNftsStatus({hasData, isError, isPaused, isNodeSynced}: State): "ready" | "error" | "loading" {
    if (hasData) return "ready";
    return isError || isPaused || !isNodeSynced ? "error" : "loading";
}
