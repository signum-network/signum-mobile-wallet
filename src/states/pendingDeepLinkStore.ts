import { create } from "zustand";

export type SignDeepLinkParams = {
  transactionBytes: string;
  callbackUrl: string;
  nodeHost: string;
};

export type ConnectDeepLinkParams = {
  appName: string;
  callbackUrl: string;
  network: string;
};

export type PayDeepLinkParams = {
  amountPlanck?: string;
  recipient?: string;
  message?: string;
  messageIsText?: boolean;
  encrypt?: boolean;
};

export type DeepLink =
  | { action: "sign"; params: SignDeepLinkParams }
  | { action: "connect"; params: ConnectDeepLinkParams }
  | { action: "pay"; params: PayDeepLinkParams };

/**
 * Every received link gets its own id - even if the very same link is opened twice - so that
 * screens can tell requests apart and late async work never touches a newer request.
 */
export type PendingDeepLink = DeepLink & {
  id: number;
  /** Set once a sign request was broadcast, so it can never be offered for signing again */
  transactionId?: string;
};

/**
 * Sign and connect share a single route, which renders the current request. With a route for each, switching
 * between them would stack up hidden screens that all process the current request.
 */
export const DEEPLINK_REQUEST_PATH = "/dashboard/deeplink";

/**
 * Where to navigate for a received link - or null if the open screen takes over the new request by itself.
 */
export const getDeepLinkTarget = (
  currentPathname: string,
  action: DeepLink["action"],
) => {
  if (action === "pay") return "/dashboard/overview/send";
  return currentPathname === DEEPLINK_REQUEST_PATH
    ? null
    : DEEPLINK_REQUEST_PATH;
};

interface State {
  pendingDeepLink: PendingDeepLink | null;
  setPendingDeepLink: (deepLink: DeepLink) => void;
  /** Marks the request as broadcast. No-op if another request took over. */
  completePendingDeepLink: (id: number, transactionId: string) => void;
  /** Ends the request. No-op if another request took over. */
  clearPendingDeepLink: (id: number) => void;
}

let lastId = 0;

export const pendingDeepLinkStore = create<State>((set) => ({
  pendingDeepLink: null,

  setPendingDeepLink: (deepLink) => {
    set({ pendingDeepLink: { ...deepLink, id: ++lastId } });
  },

  completePendingDeepLink: (id, transactionId) => {
    set((state) =>
      state.pendingDeepLink?.id === id
        ? { pendingDeepLink: { ...state.pendingDeepLink, transactionId } }
        : state,
    );
  },

  clearPendingDeepLink: (id) => {
    set((state) =>
      state.pendingDeepLink?.id === id ? { pendingDeepLink: null } : state,
    );
  },
}));
