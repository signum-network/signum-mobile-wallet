import {array, number, object, string} from "yup";
import {fetchIpfsJson} from "@/utils/ipfs/fetchIpfsJson";
import {toIpfsUrl} from "@/utils/toIpsUrl";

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

export const parseNftDescriptor = (descriptor: unknown) => nftDescriptorSchema.validate(descriptor);

export async function fetchNftDescriptor(descriptorCid: string, gateways: string[]) {
    const descriptor = await fetchIpfsJson(toIpfsUrl(descriptorCid)!, gateways);
    return parseNftDescriptor(descriptor);
}
