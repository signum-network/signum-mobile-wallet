import {useQuery} from "@tanstack/react-query";
import {fetchNftDescriptor} from "@/utils/nft/fetchNftDescriptor";
import {ipfsGatewayStore} from "@/states/ipfsGatewayStore";
import type {Account, Transaction} from "@signumjs/core";
import {useMemo} from "react";

interface Props {
    account?: Account;
    transaction?: Transaction
}

export const useNftMetaData = ({transaction, account}: Props) => {
    const gateways = ipfsGatewayStore((state) => state.gateways);

    const descriptorCid = useMemo(() => {
        try {
            const {descriptor} = JSON.parse(transaction?.attachment?.description ?? account?.description ?? "")
            return descriptor as string ?? null;
        } catch {
            return null
        }
    }, [transaction?.attachment, account?.description]);


    const {data: nftMetaData, isLoading, error} = useQuery({
        queryKey: ["fetchNftDescriptor", descriptorCid, gateways],
        queryFn: () => fetchNftDescriptor(descriptorCid!, gateways),
        enabled: Boolean(descriptorCid),
        retry: 1,
        retryDelay: 1000
    })

    return {nftMetaData, isLoading, error}
}
