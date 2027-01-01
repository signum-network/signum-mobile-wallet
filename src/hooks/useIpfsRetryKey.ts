import {appStore} from "@/states/appStore";
import {ipfsGatewayStore} from "@/states/ipfsGatewayStore";

/**
 * Changes whenever it is worth to try failed IPFS images again, i.e. after the
 * gateways were edited, or the connection is back.
 */
export const useIpfsRetryKey = () => {
    const isOnline = appStore((state) => state.isOnline);
    const gateways = ipfsGatewayStore((state) => state.gateways);
    return [isOnline, ...gateways].join("|");
};
