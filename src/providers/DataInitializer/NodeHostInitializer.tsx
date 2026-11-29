import {useEffect, useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {useNodeHostStore} from "@/hooks/useNodeHostStore";
import {useLedgerService} from "@/hooks/useLedgerService";
import {useAppStore} from "@/hooks/useAppStore";
import type {NodeHost, PublicNodeHost} from "@/types/nodeHost";
import {ChainService} from "@signumjs/core";

import {
    PUBLIC_SIGNUM_PUBLIC_RESOURCES_URL,
    PUBLIC_SIGNUM_AVERAGE_BLOCK_TIME_IN_MILLISECONDS,
    PUBLIC_SIGNUM_DEFAULT_NODE_NAME,
    PUBLIC_SIGNUM_DEFAULT_NODE_URL,
} from "@/types/constants";

const NODE_PROBE_TIMEOUT_IN_MILLISECONDS = 5_000;
const NODE_SELECTION_RETRY_IN_MILLISECONDS = 15_000;
const NODE_LIST_REFRESH_IN_MILLISECONDS = 15 * 60_000;

type BlockchainStatus = {
    numberOfBlocks: number;
    lastBlockchainFeederHeight: number;
};

type NodeProbeResult = {
    node: NodeHost;
};

const defaultMainnetNode: NodeHost = {
    name: PUBLIC_SIGNUM_DEFAULT_NODE_NAME,
    url: PUBLIC_SIGNUM_DEFAULT_NODE_URL,
    isTestnet: false,
};

const withTimeout = async <T,>(promise: Promise<T>, timeout: number): Promise<T> => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(
            () => reject(new Error("Node probe timed out")),
            timeout
        );
    });

    try {
        return await Promise.race([promise, timeoutPromise]);
    } finally {
        if (timeoutId) clearTimeout(timeoutId);
    }
};

export const NodeHostInitializer = () => {
    const [nodeSelectionAttempt, setNodeSelectionAttempt] = useState(0);
    const {isOnline} = useAppStore();
    const {ledgerService} = useLedgerService();
    const {
        connectionType,
        activeNodeHost,
        reliableNodeHost,
        setActiveNodeHost,
        setReliableNodeHost,
        setTestnetReliableNodeHost,
        setIsActiveNodeAvailable,
        setIsActiveNodeSynced,
        setActiveNodeSyncedPercentage,
        setActiveNodeNumberOfBlocks,
        resetActiveNodeHost,
    } = useNodeHostStore();

    const {data} = useQuery({
        queryKey: ["fetchReliableNodeHosts"],
        queryFn: async () => {
            const reliableNodesMap = new Map<string, NodeHost>();
            const testnetReliableNodesMap = new Map<string, NodeHost>();
            const res = await fetch(`${PUBLIC_SIGNUM_PUBLIC_RESOURCES_URL}/nodes.json`);
            if (!res.ok) {
                throw new Error(`Failed to load node list (${res.status})`);
            }
            const response: any = await res.json();
            const mainnetNodes = response.mainnet;
            const testnetNodes = response.testnet;

            mainnetNodes.forEach(({name, url}: PublicNodeHost) => {
                if (url.includes("localhost")) return;
                if (reliableNodesMap.has(url)) return;
                reliableNodesMap.set(url, {
                    name,
                    url,
                    isTestnet: false,
                });
            });

            // Keep a built-in candidate in case the public list is stale or incomplete.
            if (!reliableNodesMap.has(defaultMainnetNode.url)) {
                reliableNodesMap.set(defaultMainnetNode.url, defaultMainnetNode);
            }

            testnetNodes.forEach(({name, url}: PublicNodeHost) => {
                if (url.includes("localhost")) return;
                if (testnetReliableNodesMap.has(url)) return;
                testnetReliableNodesMap.set(url, {
                    name,
                    url,
                    isTestnet: true,
                });
            });

            const sortByName = (a: NodeHost, b: NodeHost) => {
                const nameA = a.name.toLowerCase();
                const nameB = b.name.toLowerCase();
                if (nameA < nameB) return -1;
                if (nameA > nameB) return 1;
                return 0;
            };

            const mainnet = Array.from(reliableNodesMap.values()).sort(sortByName);
            const testnet = Array.from(testnetReliableNodesMap.values()).sort(sortByName);

            return {
                mainnet,
                testnet,
            }
        },
        refetchOnMount: false,
        refetchOnWindowFocus: false,
        refetchOnReconnect: true,
        refetchInterval: NODE_LIST_REFRESH_IN_MILLISECONDS,
        staleTime: NODE_LIST_REFRESH_IN_MILLISECONDS,
    });

    useEffect(() => {
        if(data){
            console.log('[NodeHostInitializer] Reliable node hosts loaded:', data);
            setReliableNodeHost(data.mainnet);
            setTestnetReliableNodeHost(data.testnet);
        }
    }, [data]);

    useEffect(() => {
        if (
            !reliableNodeHost.length ||
            activeNodeHost.name ||
            connectionType === "manual"
        ) {
            return;
        }

        let cancelled = false;
        let retryTimeout: ReturnType<typeof setTimeout> | undefined;

        async function probe(node: NodeHost): Promise<NodeProbeResult> {
            const status = await withTimeout(
                new ChainService({nodeHost: node.url}).query<BlockchainStatus>(
                    "getBlockchainStatus"
                ),
                NODE_PROBE_TIMEOUT_IN_MILLISECONDS
            );

            const isSynced =
                status.lastBlockchainFeederHeight - status.numberOfBlocks <= 1;
            if (!isSynced) {
                throw new Error("Node is not synchronized");
            }

            return {node};
        }

        async function determineBestNodeHost(nodeHosts: NodeHost[]) {
            try {
                // Promise.any ignores failed/offline nodes and resolves as soon as the
                // first synchronized node responds. Do not wait for every timeout.
                const {node} = await Promise.any(nodeHosts.map(probe));
                if (!cancelled) setActiveNodeHost(node);
            } catch {
                if (cancelled) return;

                // All candidates may be temporarily unavailable. Try again shortly.
                retryTimeout = setTimeout(
                    () => setNodeSelectionAttempt((attempt) => attempt + 1),
                    NODE_SELECTION_RETRY_IN_MILLISECONDS
                );
            }
        }

        const nodeCandidates = Array.from(
            new Map(
                [...reliableNodeHost, defaultMainnetNode].map((node) => [
                    node.url,
                    node,
                ])
            ).values()
        );

        void determineBestNodeHost(nodeCandidates);

        return () => {
            cancelled = true;
            if (retryTimeout) clearTimeout(retryTimeout);
        };
    }, [reliableNodeHost, activeNodeHost, connectionType, nodeSelectionAttempt]);

    // TODO: Once SignumJS has improved the selectBestHost method, clean the active node host if active node is syncing
    const {data: blockchainStatus, error: blockchainStatusError} = useQuery({
        queryKey: ["fetchBlockchainStatus", activeNodeHost.url],
        queryFn: async () => {
            const status = await ledgerService!.node.fetchBlockchainStatus();
            const {numberOfBlocks, lastBlockchainFeederHeight} = status;
            const percentageRaw = (numberOfBlocks / lastBlockchainFeederHeight) * 100;
            return {
                numberOfBlocks,
                isSynced: lastBlockchainFeederHeight - numberOfBlocks <= 1,
                syncedPercentage: Number(percentageRaw.toFixed(2)),
            };
        },
        refetchInterval: PUBLIC_SIGNUM_AVERAGE_BLOCK_TIME_IN_MILLISECONDS,
        enabled: !!activeNodeHost.url && !!ledgerService,
    });

    useEffect(() => {
        if (blockchainStatus) {
            setActiveNodeSyncedPercentage(blockchainStatus.syncedPercentage);
            setActiveNodeNumberOfBlocks(blockchainStatus.numberOfBlocks);
            setIsActiveNodeSynced(blockchainStatus.isSynced);
            setIsActiveNodeAvailable(true);
        }
    }, [blockchainStatus]);

    useEffect(() => {
        if (blockchainStatusError) {
            setIsActiveNodeAvailable(false);
            if (isOnline && connectionType === "automatic") resetActiveNodeHost();
        }
    }, [blockchainStatusError]);

    return null;
};
