// Constant of global keys available for public

export const PUBLIC_PIN_LENGTH = 6;

export const PUBLIC_PIN_MAX_ATTEMPTS = 5;

export const PUBLIC_PIN_HASH_ITERATIONS = 100000;

export const PUBLIC_INACTIVITY_AUTO_LOCK = (__DEV__ ? 30 : 5) * 60_000;

export const PUBLIC_SIGNUM_PUBLIC_RESOURCES_URL =
  "https://signum-network.github.io/public-resources";

export const PUBLIC_SIGNUM_DEFAULT_NODE_URL = "https://europe.signum.network";
export const PUBLIC_SIGNUM_DEFAULT_NODE_NAME = "Europe";

export const PUBLIC_SIGNUM_ACCOUNT_ACTIVATOR_MAINNET_URL =
  "https://activator.signum.network";

export const PUBLIC_SIGNUM_ACCOUNT_ACTIVATOR_TESTNET_URL =
  "https://activator.testnet.signum.network";

export const PUBLIC_SIGNUM_AVERAGE_BLOCK_TIME_IN_MILLISECONDS = 240_000;

export const PUBLIC_SIGNUM_AVERAGE_BLOCK_TIME_IN_MINUTES =
  PUBLIC_SIGNUM_AVERAGE_BLOCK_TIME_IN_MILLISECONDS / 60000;

export const PUBLIC_SIGNUM_FETCH_ACCOUNT_DATA_INTERVAL = 60_000;

export const PUBLIC_SIGNUM_FETCH_ACCOUNT_DATA_INTERVAL_WHILE_ACTIVATING = 15_000;

export const PUBLIC_SIGNUM_COMMITMMENT_HEIGHT_DEADLINE = 1440;

export const PUBLIC_POOL_STATUS_TIMEOUT = 5_000;

export const PUBLIC_SIGNUM_EXPLORER_MAINNET_URL =
  "https://explorer.signum.network";

export const PUBLIC_SIGNUM_EXPLORER_TESTNET_URL =
  "https://t-chain.signum.network";

export const PUBLIC_CURRENT_OS = process.env.EXPO_OS as "ios" | "android";

// Tried in this order. ipfs.io is last, as it rejects requests by rate limit quite often
export const PUBLIC_IPFS_DEFAULT_GATEWAYS = [
  "https://ipfs.orbitor.dev/ipfs",
  "https://gateway.pinata.cloud/ipfs",
  "https://ipfs.filebase.io/ipfs",
  "https://ipfs.io/ipfs",
];

export const PUBLIC_IPFS_GATEWAY_TIMEOUT = 10_000;

// Contracts that map NFTs to their owners, maintained by signumart.io
export const PUBLIC_NFT_REGISTRY_MAINNET_ID = "7396805537704757103";
export const PUBLIC_NFT_REGISTRY_TESTNET_ID = "3052403451970700064";

export const PUBLIC_NFT_LIST_LIMIT = 20;

export const PUBLIC_SIGNUM_ART_MAINNET_URL = "https://www.signumart.io";
export const PUBLIC_SIGNUM_ART_TESTNET_URL = "https://test.signumart.io";

export const PUBLIC_SIGNUM_SWAP_MAINNET_URL = "https://www.signumswap.com";
export const PUBLIC_SIGNUM_SWAP_TESTNET_URL = "https://test.signumswap.com";

// Constants of predefined keys for Expo Secure Store

export const SECURE_STORE_PIN_KEY = "PIN_KEY";

export const SECURE_STORE_PIN_SALT = "PIN_SALT";

export const SECURE_STORE_AUTH_ATTEMPTS_KEY = "AUTH_ATTEMPTS";

export const PUBLIC_RESERVED_SIGNA_FOR_TX_FEE = 0.5;

export const PUBLIC_BURN_ACCOUNT_ID = "0"

export const PUBLIC_MAX_ACCOUNTS = 25;
