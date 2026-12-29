import type {QueryClient} from "@tanstack/react-query";

/**
 * Asks the node for the current list and prices. Names and images never change.
 */
export async function refreshNfts(queryClient: QueryClient): Promise<void> {
    await Promise.all(
        ["fetchOwnedNfts", "fetchNftContract", "fetchHeight"].map((key) =>
            queryClient.invalidateQueries({queryKey: [key]})
        )
    );
}
