import {useEffect, useRef, useState} from "react";
import {Image, type ImageProps} from "expo-image";
import {useIpfsRetryKey} from "@/hooks/useIpfsRetryKey";
import {ipfsGatewayStore} from "@/states/ipfsGatewayStore";
import {getIpfsCandidates} from "@/utils/ipfs/gateways";
import {startGatewayWalk} from "@/utils/ipfs/gatewayWalk";
import {createSlots} from "@/utils/ipfs/slots";

// Android downloads four images at once. More would only wait, while their timeout is running
const acquireSlot = createSlots(4);

const isCached = async (uri: string) => Boolean(await Image.getCachePathAsync(uri));

type Props = Omit<ImageProps, "source"> & {
    /** The "ipfs://<cid>" uri, see toIpfsUrl */
    source?: string | null;
};

/**
 * Loads an image from the first IPFS gateway that delivers it, and caches it on the phone.
 * Tries again after a failure, once the gateways or the connection changed.
 */
export const IpfsImage = ({source, onLoad, onError, onProgress, ...props}: Props) => {
    const retryKey = useIpfsRetryKey();
    const [uri, setUri] = useState<string | null>(null);
    const walkRef = useRef<ReturnType<typeof startGatewayWalk>>(undefined);
    const loadedSourceRef = useRef<string | null>(null);
    const onErrorRef = useRef(onError);
    onErrorRef.current = onError;

    useEffect(() => {
        if (source && loadedSourceRef.current === source) return;

        loadedSourceRef.current = null;
        setUri(null);
        const walk = startGatewayWalk({
            candidates: getIpfsCandidates(source, ipfsGatewayStore.getState().gateways),
            isCached,
            acquireSlot,
            onShow: setUri,
            onFail: () => {
                setUri(null);
                onErrorRef.current?.({error: `No IPFS gateway delivered ${source}`});
            },
        });
        walkRef.current = walk;
        return walk.stop;
    }, [source, retryKey]);

    if (!uri) return null;

    return (
        <Image
            // A new instance per gateway, so that events can be assigned to it
            key={uri}
            cachePolicy="memory-disk"
            {...props}
            // Cached by url and not by cid: Android also stores broken responses, and
            // those of one gateway must not get in the way of the others
            source={uri}
            onLoad={(event) => {
                loadedSourceRef.current = source ?? null;
                walkRef.current?.loaded(uri);
                onLoad?.(event);
            }}
            onProgress={(event) => {
                walkRef.current?.progressed(uri);
                onProgress?.(event);
            }}
            onError={() => walkRef.current?.failed(uri)}
        />
    );
};
