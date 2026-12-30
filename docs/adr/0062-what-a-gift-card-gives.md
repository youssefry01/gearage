# ADR 0062: What a gift card gives in the game

Status: accepted (2026-12-30). Adds to ADR 0059.

## Context

People buy points, not euros: "how many VP is this?" decides which card they take. The numbers are set by the games, change without notice, and are not always the same everywhere.

- **Riot** publishes no list per card. Several shops print the same numbers: 10 is 1,000 VP or 1,240 RP, 20 is 2,050 or 2,540, 25 is 2,565 or 3,190, 50 is 5,350 or 6,500, in euros and in dollars. A League of Legends card gives less than the nearest bundle in the game, which costs 10.99 and not 10.
- **Roblox** turns a card into credit in the money of the account, from any country since March 2024, and sells Robux from it at the prices of that country. The same $10 is about 1,000 Robux in the United States and about 500 in Europe. Other cards add a fixed number of Robux everywhere.
- **Steam** turns a card into the money of the wallet.

## Decision

1. The numbers are details of the product (`vp`, `rp`, `robux`, `robux_by_region`), so staff change them in the editor and nothing is worked out while selling.
2. The name of a sample card carries them, so search, cart, order, invoice and emails show them without more code. The product page shows them next to the price and on each amount.
3. **Robux from a card in money are always "about"**, with the reason. Points and fixed Robux are not.
4. A card that works everywhere has the region **Global**, which comes first. When its Robux depend on the account, the page shows a small table by region. Only regions whose prices are published are in it: United States, United Kingdom and the euro countries.
5. **No global card for Valorant, League of Legends or PlayStation.** Riot and Sony lock codes to a region, so the sample catalog does not pretend otherwise. Staff can still choose Global for a card their supplier sells that way.

## Consequences

- The numbers grow old. The launch checklist asks to check them with the prices.
- The sample numbers for Robux come from bundle prices (`robuxFor` in the seed), the largest bundle first.
