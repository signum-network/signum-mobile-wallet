# NFT Assets: Design

**Date:** 2026-12-29
**Status:** Approved in conversation on 2026-12-29

## Intent

Owners see the NFTs of the selected account inside the wallet, through any
Signum node and without depending on the signumart backend. Everything beyond
looking happens on signumart.io.

## Goals

- The Tokens screen becomes **Assets** with two tabs: **Tokens** (unchanged) and **NFTs**.
- The NFT tab shows up to **20** NFTs and the **total count**.
- Tapping an NFT opens it on signumart.io. "View all" opens the account's public profile there, which needs no connected wallet.
- Thumbnails are cached on the phone and are not downloaded again after a restart.
- Accounts without NFTs see an inviting screen that leads to signumart.io.
- IPFS gateways are configurable in the settings. All IPFS content in the wallet uses them.

**Non-goals:** transferring, selling, or viewing NFT details in the wallet; paging
beyond 20; listing burned NFTs.

**Must not happen:** a failed request must never look like "you own no NFTs".

## Data

Ownership registry contract (mirrors ownership, lags a few minutes behind):

| Network | Contract               |
| ------- | ---------------------- |
| mainnet | `7396805537704757103`  |
| testnet | `3052403451970700064`  |

The testnet ID was found by its machine code hash (`5731840049659959155`, the
same as on mainnet). It has the same creator address and contains entries.

- List: `getATMapValues(at, key1=<accountId>, value=1, firstIndex=0, lastIndex=19)`, newest first.
  SignumJS 3.3.2 drops `value` and the paging arguments, so this uses `ledger.service.query`.
- Count: `getATMapValue(at, key1=2, key2=<accountId>)`, `"0"` if absent.
- Name and image: from the NFT contract's description JSON, `nm` and the first `av` key.
  7 of 39 sampled NFTs lack both. For those, the IPFS file named by `descriptor`
  provides `name` and `media[].thumb`.

## Caching

- **Thumbnails:** expo-image's disk cache, stored per gateway URL. A cached copy from any gateway in the list is
  used first. Only removing a gateway makes its images download again. Storing them by CID is not safe: Android
  also caches a gateway's broken response, which would then block the image for all gateways.
  The system may clear this cache when storage runs low; images are then downloaded again.
- **Name and image CID:** stored in a new SQLite table `nfts`, like token metadata today. They never change
  for an NFT. Without them, older NFTs would need IPFS on every start just to find their thumbnail.
- **Ownership is not cached on disk,** so the wallet never shows outdated ownership as current.

## Links

| Action    | Mainnet                                         | Testnet                                          |
| --------- | ----------------------------------------------- | ------------------------------------------------ |
| Tap NFT   | `https://www.signumart.io/item/<nftId>`         | `https://test.signumart.io/item/<nftId>`         |
| View all  | `https://www.signumart.io/profile/<accountId>`  | `https://test.signumart.io/profile/<accountId>`  |
| Invite    | `https://www.signumart.io/explore`              | `https://test.signumart.io/explore`              |

## NFT tab

```
[ Tokens | NFTs ]
872 NFTs
┌───────┐ ┌───────┐
│ image │ │ image │
│ name  │ │ name  │
└───────┘ └───────┘
[ View all on signumart.io ]
```

- **Loading:** spinner.
- **Error:** message and retry button. Also shown while the node is unavailable or not synced.
- **Empty:** icon, headline, one sentence, button to explore signumart.io.
- **Single NFT fails:** placeholder image, NFT ID as name, still tappable.

## IPFS gateways

- Settings page "IPFS Gateways": ordered list with add, remove, move up, move down, and reset.
- Gateways are tried in order. An error or 10 seconds without an answer moves on to the next.
  Four images load at once; waiting for a turn does not count. The last gateway is given all the time it needs.
- Failed images are tried again once the gateways change or the connection is back.
- Only `https` URLs, no duplicates. The last remaining gateway cannot be removed.
- Defaults: `ipfs.orbitor.dev`, `gateway.pinata.cloud`, `ipfs.filebase.io`, `ipfs.io`.
  `ipfs.io` is the only gateway today, and it answered every test request with 429.
- CIDs come from the chain and are untrusted: anything that is not a plain CID or CID path is ignored.

## Approaches

| Approach                           | Assessment                                                                       |
| ---------------------------------- | -------------------------------------------------------------------------------- |
| **Registry via node (chosen)**     | Works on every node. Needs one request per NFT for its metadata, so 20 at most.  |
| signumart query API                | All metadata in one request, but depends on the backend the registry replaces.   |

## My calls

- `toIpfsUrl` returns `ipfs://<cid>`, and a new `IpfsImage` resolves it. Existing screens only swap their image component.
- The route stays `/dashboard/tokens`, so existing links keep working.
- New gateways are checked for format only. A live check would wrongly reject rate-limited ones.
