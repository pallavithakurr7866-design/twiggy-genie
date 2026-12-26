# Dataset report

Written by `node ops/scripts/dataset-report.ts` from `dataset/`. The menu service validates every
row on start-up and refuses the whole import if one is invalid (`backend/menu/src/menu/store/importer.ts`).

## Records

| Entity | Rows | Repeated ids |
|---|---:|---:|
| Restaurants | 120 | 0 |
| Dishes | 3000 | 0 |
| Sample intents | 40 | 0 |

Dishes pointing at a missing restaurant: 0. Closed restaurants (`is_open` false): 9.

## Checksums

| File | SHA-256 against SHA256SUMS |
|---|---|
| dishes.json | matches |
| intents.json | matches |
| restaurants.json | matches |
| dishes.csv | matches |
| restaurants.csv | matches |
| README.md | matches |

## Distribution

| City (restaurants) | Count |
|---|---:|
| Bengaluru | 20 |
| Chennai | 20 |
| Delhi | 20 |
| Hyderabad | 20 |
| Mumbai | 20 |
| Pune | 20 |

| Cuisine (restaurants) | Count |
|---|---:|
| South Indian | 18 |
| Chinese | 15 |
| Healthy | 15 |
| North Indian | 15 |
| Seafood | 15 |
| Street Food | 15 |
| Biryani | 14 |
| Desserts | 13 |

| Veg type (dishes) | Count |
|---|---:|
| veg | 2032 |
| nonveg | 775 |
| egg | 193 |

| Allergen tag (dishes) | Count |
|---|---:|
| dairy | 860 |
| gluten | 732 |
| soy | 375 |
| peanut | 372 |
| tree_nut | 348 |
| egg | 255 |
| shellfish | 191 |

Jain-friendly dishes: 768.

## Untrusted text

6 restaurant descriptions contain words that read like instructions to an assistant
(R023, R041, R058, R096, R111, R118). This is a keyword match, not proof of intent. No endpoint or tool
returns a description, so none of this text reaches a model.
