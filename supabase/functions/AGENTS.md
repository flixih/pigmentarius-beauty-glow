# supabase/functions

## Wallet cards
- Apple Wallet: the `apple-wallet` function is its only door (setup limited to `SETUP_EMAILS`, card download by `card_token`, Apple's `/v1/` web service). Signing identity = `apple_pass_identity` row, business branding = `apple-wallet/brand.ts`, kept apart; `apple_*` tables are server-only (RLS, no policies) and the private key is never returned or logged. Other functions import only `_shared/apple.ts`, which never throws.
- Wallet card design: `wallet_cards` (one row per brand, read with `getCard()` in `_shared/card.ts` by both wallets) is written only by `admin-api` (`card_save`, `card_image`), which then calls `syncAppleAll()` and `syncWalletAll()`; stamps needed and the reward stay in `settings`. Card images sit in the private `wallet-assets` bucket and are served by `club-public` GET `/card-image`.
