import {Redirect} from "expo-router";
import {pendingDeepLinkStore} from "@/states/pendingDeepLinkStore";
import {ConnectDAppScreen} from "./ConnectDApp";
import {SignScreen} from "./Sign";

/**
 * Renders the current deeplink request, sign as well as connect.
 *
 * The deeplink route stays mounted in its hidden tab, so the screens are keyed by request id: each
 * request starts with fresh state. Once a request has ended, the user is sent to the overview.
 */
export const DeepLinkRequestScreen = () => {
    const request = pendingDeepLinkStore((state) => state.pendingDeepLink);

    if (!request) {
        // only redirects while focused
        return <Redirect href="/dashboard/overview"/>;
    }

    switch (request.action) {
        case "sign":
            return <SignScreen
                key={request.id}
                requestId={request.id}
                params={request.params}
                transactionId={request.transactionId}
            />;
        case "connect":
            return <ConnectDAppScreen key={request.id} requestId={request.id} params={request.params}/>;
        default:
            // a payment request, which is about to open the send screen
            return null;
    }
};
