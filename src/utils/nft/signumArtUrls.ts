import {PUBLIC_SIGNUM_ART_MAINNET_URL, PUBLIC_SIGNUM_ART_TESTNET_URL} from "@/types/constants";

const getBaseUrl = (isTestnet: boolean) =>
    isTestnet ? PUBLIC_SIGNUM_ART_TESTNET_URL : PUBLIC_SIGNUM_ART_MAINNET_URL;

export const getNftUrl = (nftId: string, isTestnet: boolean) => `${getBaseUrl(isTestnet)}/item/${nftId}`;

export const getOwnedNftsUrl = (accountId: string, isTestnet: boolean) =>
    `${getBaseUrl(isTestnet)}/profile/${accountId}`;

export const getExploreUrl = (isTestnet: boolean) => `${getBaseUrl(isTestnet)}/explore`;
