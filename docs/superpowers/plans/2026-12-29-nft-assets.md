# NFT Assets Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show the selected account's NFTs in an Assets screen with tabs, and make IPFS gateways configurable.

**Architecture:** An `NftService` reads the ownership registry through the active node. IPFS references become `ipfs://` URIs, which one image component and one JSON fetcher resolve over an ordered, persisted gateway list. Pure logic lives in `src/utils` and is unit-tested; screens stay thin.

**Tech Stack:** Expo 54, React Native, expo-router, NativeWind, zustand, React Query, SignumJS 3.3.2, vitest.

**Spec:** `docs/superpowers/specs/2026-12-29-nft-assets-design.md`

## Global Constraints

- No new dependencies.
- Registry: mainnet `7396805537704757103`, testnet `3052403451970700064`.
- NFT limit: 20. Gateway timeout: 10 000 ms.
- Art base URL: `https://www.signumart.io`, testnet `https://test.signumart.io`.
- Every new text exists in all 8 locales: de, en, es, fr, pt, ru, uk, zh.
- Work on branch `feat/nft-assets` from `develop`, in its own git worktree: the main checkout holds unrelated, uncommitted deep-link changes. Stage files by path only.
- Checks: `npx vitest run` and `npx tsc --noEmit`, run in parallel. Both passed before this work.

## Review Focus

- Node request fails: error with retry, never the invite screen (Task 3 test: rejection propagates).
- Description is empty, not JSON, or has non-string fields: placeholder, no crash (Task 3 test).
- Malicious CID such as `../../x` or `https://evil`: ignored (Task 1 test).
- User enters a gateway without `/ipfs`, or the same one with a trailing slash: normalized, duplicate rejected (Task 1 test).
- Account or network switch while loading: no NFTs of the previous account (Task 4: both are in the query key; manual check).

---

### Task 1: Gateway logic and store

**Files:**
- Create: `src/utils/ipfs/gateways.ts`, `src/utils/ipfs/fetchIpfsJson.ts`, `src/states/ipfsGatewayStore.ts`
- Modify: `src/types/constants.ts`
- Test: `tests/utils/ipfs/gateways.test.ts`, `tests/utils/ipfs/fetchIpfsJson.test.ts`, `tests/states/ipfsGatewayStore.test.ts`

**Interfaces (produces):**
- constants: `PUBLIC_IPFS_DEFAULT_GATEWAYS: string[]`, `PUBLIC_IPFS_GATEWAY_TIMEOUT = 10_000`
- `normalizeGateway(input: string): string | null`
- `getIpfsCandidates(uri: string | null | undefined, gateways: string[]): string[]`
- `fetchIpfsJson(uri: string, gateways: string[]): Promise<unknown>`
- `ipfsGatewayStore` with `gateways: string[]`, `addGateway(input): "added" | "invalid" | "duplicate"`, `removeGateway(url)`, `moveGateway(url, direction: -1 | 1)`, `reset()`

- [ ] **Step 1: Write the failing tests**

```ts
// gateways.test.ts
const CID = "QmeAYLYjQHwXqysUTqroxRhkFVvWjqhG5WULaydcXWWGsf";
it.each([
  ["https://a.io/ipfs/", "https://a.io/ipfs"],
  [" https://a.io ", "https://a.io/ipfs"],
  ["http://a.io/ipfs", null],
  ["nonsense", null],
  ["", null],
])("normalizes %s", (input, expected) => expect(normalizeGateway(input)).toBe(expected));

it("lists one url per gateway in order", () =>
  expect(getIpfsCandidates(`ipfs://${CID}`, ["https://a.io/ipfs", "https://b.io/ipfs"]))
    .toEqual([`https://a.io/ipfs/${CID}`, `https://b.io/ipfs/${CID}`]));
it("supports paths", () =>
  expect(getIpfsCandidates(`ipfs://${CID}/1.png`, ["https://a.io/ipfs"])).toEqual([`https://a.io/ipfs/${CID}/1.png`]));
it.each([null, undefined, "", "ipfs://", "ipfs://../../x", `ipfs://${CID}/../x`, "https://evil.io/x"])(
  "ignores %s", (uri) => expect(getIpfsCandidates(uri, ["https://a.io/ipfs"])).toEqual([]));

// fetchIpfsJson.test.ts, with fetch stubbed through vi.stubGlobal
it("falls back after an http error");      // 429, then {a: 1} -> resolves {a: 1}, 2 calls
it("falls back after a timeout");          // first call only rejects on abort; vi.useFakeTimers, advance 10_000
it("falls back when the body is not json");
it("rejects when every gateway fails");
it("rejects for an invalid uri without fetching");

// ipfsGatewayStore.test.ts, with AsyncStorage mocked through vi.mock
it("starts with the defaults");
it("adds normalized gateways at the end"); // "https://x.io/" -> "added", last entry "https://x.io/ipfs"
it("rejects invalid and duplicate gateways");
it("moves gateways and ignores moves beyond the ends");
it("keeps the last remaining gateway");
it("resets to the defaults");
```

- [ ] **Step 2: Run `npx vitest run tests/utils/ipfs tests/states`.** Expected: new files FAIL on missing modules.
- [ ] **Step 3: Implement the interfaces.** Default gateways, in order: `https://ipfs.orbitor.dev/ipfs`, `https://gateway.pinata.cloud/ipfs`, `https://ipfs.filebase.io/ipfs`, `https://ipfs.io/ipfs`. A CID matches `/^[A-Za-z0-9]{46,}$/`; path segments match `/^[\w.-]+$/` and are never `.` or `..`. The timeout covers reading the body. Build the store like `src/states/nodeHostStore.ts` (persist name `ipfs-gateway-storage`, `registerStore`).
- [ ] **Step 4: Run both checks.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: add ipfs gateway list with fallback`

### Task 2: Use the gateways for all IPFS content

**Files:**
- Create: `src/components/IpfsImage.tsx`
- Modify: `src/utils/toIpsUrl.ts`, `src/types/constants.ts`, `src/hooks/useNftMetaData.ts`, `src/components/NftDescriptor.tsx`, `src/components/Token/Avatar/index.tsx`, `src/components/Account/Avatar/index.tsx`, `src/components/Account/SwitcherFancy.tsx`, `src/components/Account/AccountCardFancy.tsx`, `src/components/Account/GenericAccountCard/{AccountAvatar,BackgroundLayer}.tsx`, `src/features/Dashboard/Transfer/sections/Recipient/RecipientAccountRowFancy.tsx`, `src/features/Dashboard/Deeplinking/Sign/components/previews/{AccountInfoPreview,TokenIssuancePreview}.tsx`
- Test: `tests/utils/toIpfsUrl.test.ts`

**Interfaces:**
- Consumes: Task 1.
- Produces: `toIpfsUrl(cid?: string | null): string | null` now returns `ipfs://<cid>`; `IpfsImage(props: Omit<ImageProps, "source"> & { source?: string | null })`; `useNftMetaData` keeps its signature and additionally accepts `descriptorCid?: string | null`.

- [ ] **Step 1: Write the failing test:** `toIpfsUrl("abc")` is `"ipfs://abc"`; `null`, `undefined` and `""` give `null`. Run it. Expected: FAIL.
- [ ] **Step 2: Implement `toIpfsUrl` and `IpfsImage`.** `IpfsImage` renders expo-image with `{uri: candidate, cacheKey: source}`, and `cachePolicy="memory-disk"` by default, so a cached image survives restarts and gateway changes. On error, or after `PUBLIC_IPFS_GATEWAY_TIMEOUT` without `onLoad`, it moves to the next candidate. The caller's `onError` fires once, after the last candidate or if there is none. A changed `source` or gateway list starts over.
- [ ] **Step 3: Swap `Image` for `IpfsImage`** wherever the source comes from `toIpfsUrl`. `TokenAvatar` uses `toIpfsUrl` instead of building its own URL. `useNftMetaData` uses `fetchIpfsJson`, has the gateway list in its query key, and no longer has its own timeout. Remove `PUBLIC_IPFS_GATEWAY`.
- [ ] **Step 4: Verify.** `grep -rn "PUBLIC_IPFS_GATEWAY\b" src` finds nothing. No file rendering a `toIpfsUrl` result still uses expo-image's `Image` for it. Both checks PASS.
- [ ] **Step 5: Commit** `feat: load ipfs content through the gateway list`

### Task 3: Read NFTs from the registry

**Files:**
- Create: `src/services/ledgerService/nftService/index.ts`, `src/utils/nft/parseNftDescription.ts`, `src/utils/nft/signumArtUrls.ts`
- Modify: `src/services/ledgerService/index.ts` (getter `nft`), `src/types/constants.ts`
- Test: `tests/services/nftService.test.ts`, `tests/utils/nft/parseNftDescription.test.ts`, `tests/utils/nft/signumArtUrls.test.ts`

**Interfaces (produces):**
- constants: `PUBLIC_NFT_REGISTRY_MAINNET_ID`, `PUBLIC_NFT_REGISTRY_TESTNET_ID`, `PUBLIC_NFT_LIST_LIMIT = 20`, `PUBLIC_SIGNUM_ART_MAINNET_URL`, `PUBLIC_SIGNUM_ART_TESTNET_URL`
- `NftService.fetchOwnedNfts(accountId: string, isTestnet: boolean): Promise<{ nftIds: string[]; total: number }>`
- `NftService.fetchDescription(nftId: string): Promise<string>`
- `parseNftDescription(description?: string): { name: string | null; imageCid: string | null; descriptorCid: string | null }`
- `getNftUrl(nftId, isTestnet)`, `getOwnedNftsUrl(accountId, isTestnet)`, `getExploreUrl(isTestnet)`, all returning `string`

- [ ] **Step 1: Write the failing tests**

```ts
// nftService.test.ts: context.ledger = { service: { query: vi.fn() }, contract: { getContract: vi.fn() } }
it("queries list and count of the registry"); // mainnet calls, exactly:
//   "getATMapValues", { at: "7396805537704757103", key1: "42", value: "1", firstIndex: 0, lastIndex: 19 }
//   "getATMapValue",  { at: "7396805537704757103", key1: "2", key2: "42" }
//   keyValues [{key2: "7", value: "1"}], value "872" -> { nftIds: ["7"], total: 872 }
it("uses the testnet registry");              // at: "3052403451970700064"
it("drops entries whose value is not 1");
it("never reports fewer than it lists");      // one entry, count "0" -> total 1
it("rejects if a query fails");               // either query

// parseNftDescription.test.ts
it("reads name, image and descriptor");
//   {"nm":"May 6th 1956","av":{"QmV":"image/webp"},"descriptor":"Qmb"} -> all three set
it("reads older descriptions");               // {"descriptor":"Qmb"} -> name and image null
it.each([undefined, "", "text", "null", "[]", '{"nm":5,"av":"x","descriptor":{}}'])(
  "returns nulls for %s", ...);

// signumArtUrls.test.ts: the six URLs from the spec's Links table
```

- [ ] **Step 2: Run them.** Expected: FAIL on missing modules.
- [ ] **Step 3: Implement.** `NftService` extends `LedgerSubService`, wraps calls in `handleError`, and runs both queries in parallel through `ledger.service.query`.
- [ ] **Step 4: Run both checks.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: read owned nfts from the ownership registry`

### Task 4: Assets screen with tabs

**Files:**
- Create: `src/utils/nft/nftCache.ts`, the generated migration in `src/db/drizzle`, `src/hooks/useOwnedNfts.ts`, `src/hooks/useNft.ts`, `src/features/Dashboard/Tokens/components/AssetTabs.tsx`, `src/features/Dashboard/Tokens/sections/NftList/index.tsx`, `src/features/Dashboard/Tokens/sections/NftList/components/{NftCard,NftInvite,NftLoadError}.tsx`
- Modify: `src/db/schema.ts`, `src/features/Dashboard/Tokens/index.tsx`, `src/locales/*.json`
- Test: `tests/locales.test.ts`, `tests/utils/nft/nftCache.test.ts`

**Interfaces:**
- Consumes: Tasks 2 and 3.
- Table `nfts`: `id` text primary key, `name` text not null, `imageCid` text not null.
- `resolveNft(nftId, deps: { read, write, load }): Promise<{ name: string | null; imageCid: string | null }>` in `nftCache.ts`; `read` returns the row or undefined, `write` saves one, `load` fetches from node and IPFS.
- Produces: `useOwnedNfts()` returning `{ nftIds, total, isLoading, isError, refetch }`; `useNft(nftId: string)` returning `{ name: string | null, image: string | null, isLoading }`; `NftList` without props.

- [ ] **Step 1: Write the failing test:** for each of the 8 locales, every key below exists and is a non-empty string. Run it. Expected: FAIL.

| Key                       | English text                                                                       |
| ------------------------- | ---------------------------------------------------------------------------------- |
| `bottomBar.tokens`        | Assets                                                                             |
| `assets.tokens`           | Tokens                                                                             |
| `assets.nfts`             | NFTs                                                                               |
| `assets.nftCount`         | {{total}} NFTs                                                                     |
| `assets.viewAll`          | View all on signumart.io                                                           |
| `assets.inviteTitle`      | Start your NFT collection                                                          |
| `assets.inviteDescription`| Discover digital art on signumart.io. The NFTs you own will show up here.          |
| `assets.inviteAction`     | Explore signumart.io                                                               |
| `assets.loadError`        | Your NFTs could not be loaded. Please check your connection or node and try again. |
| `assets.retry`            | Try again                                                                          |

- [ ] **Step 2: Add the texts,** translated in every locale. Expected: PASS.
- [ ] **Step 3: Write the failing cache tests, then implement `resolveNft`.** Add the table to `schema.ts` and generate its migration with drizzle-kit; never edit existing migrations.

```ts
it("returns the stored entry without loading");
it("loads and stores a complete entry");
it("does not store entries without name or image"); // so they are retried
it("still returns the loaded entry if storing fails");
it("rejects if loading fails, and stores nothing");
```

- [ ] **Step 4: Implement the hooks.** `useOwnedNfts`: query key `["fetchOwnedNfts", accountId, currentNetwork]`, enabled if `isActiveNodeSynced` and an account exists, `staleTime` and `refetchInterval` 120 000. Without a synced node and without data, `isError` is true. `useNft`: key `["fetchNftDescription", nftId, currentNetwork]`, `staleTime` 24 hours; it uses `resolveNft`, and loads the IPFS descriptor only if name or image is missing.
- [ ] **Step 5: Implement the UI** following the spec's NFT tab section. `AssetTabs` copies the pill look of `Commitment/.../ButtonTabs.tsx`. The grid is a wrapping row, not a list, because it sits in the screen's `ScrollView` and holds 20 items at most. `NftList` is mounted only while its tab is active. Links open through `Linking.openURL`. The invite uses the `images-outline` icon in a tinted circle.
- [ ] **Step 6: Run both checks.** Expected: PASS.
- [ ] **Step 7: Commit** `feat: show owned nfts in assets screen`

### Task 5: Gateway settings

**Files:**
- Create: `app/dashboard/settings/ipfs.tsx`, `src/features/Dashboard/Settings/Ipfs/index.tsx`, `src/features/Dashboard/Settings/Ipfs/components/{GatewayCard,AddGatewayDialog}.tsx`
- Modify: `src/features/Dashboard/Settings/Home/index.tsx`, `src/locales/*.json`
- Test: `tests/locales.test.ts`

**Interfaces:** consumes `ipfsGatewayStore` from Task 1.

- [ ] **Step 1: Extend the locale test** with these `settings.ipfs.*` keys. Expected: FAIL.

| Key           | English text                                                         |
| ------------- | -------------------------------------------------------------------- |
| `title`       | IPFS Gateways                                                        |
| `description` | Choose where images are loaded from                                  |
| `hint`        | Gateways are tried from top to bottom until one responds.            |
| `add`         | Add gateway                                                          |
| `url`         | Gateway URL                                                          |
| `invalid`     | Please enter a valid https URL, e.g. https://ipfs.io/ipfs            |
| `duplicate`   | This gateway is already in the list.                                 |
| `reset`       | Restore defaults                                                     |
| `resetConfirm`| This replaces your list with the default gateways.                   |
| `moveUp`      | Move up                                                              |
| `moveDown`    | Move down                                                            |

- [ ] **Step 2: Add the texts** in all locales. Expected: PASS.
- [ ] **Step 3: Implement the page.** Route file like `app/dashboard/settings/nodes.tsx`, dialog like `AddNodeDialog.tsx`. Each card shows the URL with up, down and delete buttons, labelled for screen readers. Up is disabled on the first card, down on the last, delete if only one is left. Reset asks for confirmation. The settings entry goes below "Network Nodes" with the `images` icon.
- [ ] **Step 4: Run both checks.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: add ipfs gateway settings`

### Task 6: Check in the running app

- [ ] **Step 1:** Import `8745189287196529307` (872 NFTs) as watch-only on mainnet: 20 NFTs with images, count 872, item and "View all" links open the right pages.
- [ ] **Step 2:** `17601240033176245269` and `11499746024884129754`: NFTs without on-chain name load through the descriptor.
- [ ] **Step 3:** An account without NFTs shows the invite. Offline shows the error, and retry recovers.
- [ ] **Step 4:** On testnet, `14112568674072130140` (96 NFTs) links to test.signumart.io. Switching account and network never shows the previous NFTs.
- [ ] **Step 5:** Put an unreachable gateway first: images still load. Token logos and account avatars still show. Check light and dark mode.
- [ ] **Step 6:** With thumbnails loaded, set an unreachable gateway as the only one and restart the app: the thumbnails still show. Also update an existing installation, so the migration runs on real data.
