import {PUBLIC_SIGNUM_SWAP_MAINNET_URL, PUBLIC_SIGNUM_SWAP_TESTNET_URL} from "@/types/constants";

const getBaseUrl = (isTestnet: boolean) =>
    isTestnet ? PUBLIC_SIGNUM_SWAP_TESTNET_URL : PUBLIC_SIGNUM_SWAP_MAINNET_URL;

export const getSwapTokensUrl = (isTestnet: boolean) => `${getBaseUrl(isTestnet)}/tokens`;

export const getSwapTokenUrl = (tokenId: string, isTestnet: boolean) => `${getSwapTokensUrl(isTestnet)}/${tokenId}`;
