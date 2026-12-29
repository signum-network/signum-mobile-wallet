import {useEffect, useRef, useState} from "react";
import {Image, type ImageProps} from "expo-image";
import {ipfsGatewayStore} from "@/states/ipfsGatewayStore";
import {PUBLIC_IPFS_GATEWAY_TIMEOUT} from "@/types/constants";
import {getIpfsCandidates} from "@/utils/ipfs/gateways";

type Props = Omit<ImageProps, "source"> & {
    /** The "ipfs://<cid>" uri, see toIpfsUrl */
    source?: string | null;
};

/**
 * Loads an image from the first IPFS gateway that delivers it.
 * It is cached on the phone by its cid, regardless of the gateway.
 */
export const IpfsImage = ({source, ...props}: Props) => {
    const gateways = ipfsGatewayStore((state) => state.gateways);
    // The key starts over with the first gateway, once source or gateways change
    return (
        <GatewayImage
            key={[source, ...gateways].join("|")}
            source={source ?? ""}
            candidates={getIpfsCandidates(source, gateways)}
            {...props}
        />
    );
};

type GatewayImageProps = Omit<ImageProps, "source"> & {
    source: string;
    candidates: string[];
};

const GatewayImage = ({source, candidates, onLoad, onError, ...props}: GatewayImageProps) => {
    const [index, setIndex] = useState(0);
    const [isLoaded, setIsLoaded] = useState(false);
    const onErrorRef = useRef(onError);
    onErrorRef.current = onError;

    const uri = candidates[index];
    const hasFailed = !uri;

    useEffect(() => {
        if (hasFailed) {
            onErrorRef.current?.({error: `No IPFS gateway delivered ${source}`});
        }
    }, [hasFailed, source]);

    useEffect(() => {
        if (hasFailed || isLoaded) return;
        const timeoutId = setTimeout(() => setIndex(index + 1), PUBLIC_IPFS_GATEWAY_TIMEOUT);
        return () => clearTimeout(timeoutId);
    }, [hasFailed, isLoaded, index]);

    if (hasFailed) return null;

    return (
        <Image
            cachePolicy="memory-disk"
            {...props}
            source={{uri, cacheKey: source}}
            onLoad={(event) => {
                setIsLoaded(true);
                onLoad?.(event);
            }}
            onError={() => setIndex(index + 1)}
        />
    );
};
