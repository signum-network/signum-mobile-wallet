export interface Pool {
  id: string;
  name: string;
  url: string;
  accountId: string;
}

/** Where the mining rewards of an account go to */
export type MiningTarget =
  | { kind: "solo" }
  | { kind: "pool"; pool: Pool }
  | { kind: "account"; accountId: string };

export type TargetIssue = "current" | "burn" | "noPublicKey";

export interface PoolStatus {
  state: "live" | "offline" | "unknown";
  feePercent: number | null;
}
