import {useQuery} from "@tanstack/react-query";
import {toIpfsUrl} from "@/utils/toIpsUrl";
import {fetchIpfsJson} from "@/utils/ipfs/fetchIpfsJson";
import {ipfsGatewayStore} from "@/states/ipfsGatewayStore";
import type {Account, Transaction} from "@signumjs/core";
import {useMemo} from "react";
import {array, number, object, string} from "yup";

const mediaItemSchema = object().shape({
    social: string(),
    thumb: string(),
});

const nftDescriptorSchema = object().shape({
    version: number().required(),
    name: string().required(),
    title: string(),
    description: string(),
    collectionId: string(),
    media: array().of(mediaItemSchema),
    attributes: array()
});

interface Props {
    account?: Account;
    transaction?: Transaction
    descriptorCid?: string | null
}

export const useNftMetaData = (props: Props) => {
    const {transaction, account} = props;
    const gateways = ipfsGatewayStore((state) => state.gateways);

    const descriptorCid = useMemo(() => {
        if (props.descriptorCid !== undefined) return props.descriptorCid;
        try {
            const {descriptor} = JSON.parse(transaction?.attachment?.description ?? account?.description ?? "")
            return descriptor as string ?? null;
        } catch {
            return null
        }
    }, [transaction?.attachment, account?.description, props.descriptorCid]);


    const {data: nftMetaData, isLoading, error} = useQuery({
        queryKey: ["fetchNftDescriptor", descriptorCid, gateways],
        queryFn: async () => {
            const descriptor = await fetchIpfsJson(toIpfsUrl(descriptorCid)!, gateways);
            return nftDescriptorSchema.validate(descriptor);
        },
        enabled: Boolean(descriptorCid),
        retry: 1,
        retryDelay: 1000
    })

    return {nftMetaData, isLoading, error}
}
