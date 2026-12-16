# MassMeal

MassMeal est un MVP front-end qui estime des objectifs de prise de masse et compose un repas à partir d’un parcours en trois étapes. Il n’y a ni compte, ni backend, ni envoi de données physiques; les réponses restent en mémoire dans l’onglet et disparaissent à sa fermeture.

## Démarrer

```sh
pnpm install
pnpm dev
```

Depuis la racine du monorepo, `pnpm dev` démarre le hub et MassMeal; `pnpm --filter massmeal dev` démarre uniquement cette application.

Commandes de qualité :

```sh
pnpm --filter massmeal test
pnpm --filter massmeal typecheck
pnpm --filter massmeal lint
pnpm --filter massmeal test:e2e
```

`pnpm --filter massmeal test:e2e` construit la PWA puis lance Playwright contre le serveur de prévisualisation. Installer Chromium pour Playwright si nécessaire avec `pnpm --filter massmeal exec playwright install chromium` et ses bibliothèques système avec `pnpm --filter massmeal exec playwright install-deps chromium`.

## Calculs

- Métabolisme basal Mifflin–St Jeor : `10 × poids + 6,25 × taille − 5 × âge − 161` (femme) ou `+ 5` (homme).
- TDEE : BMR multiplié par le coefficient d’activité (1,2 / 1,55 / 1,725 / 1,9).
- Objectif énergétique : TDEE + 250 kcal/jour.
- Protéines : 1,8 g/kg/jour; lipides : 0,9 g/kg/jour; glucides : calories restantes en utilisant 4/4/9 kcal/g.
- La cible affichée pour un repas représente un tiers des cibles journalières. Le moteur résout un système linéaire de trois équations (protéines, glucides, lipides) à partir des profils des trois aliments choisis. Une solution négative, nulle, singulière ou supérieure à 1 000 g pour un ingrédient est refusée et expliquée.
- Les grammes du résultat sont arrondis au dixième; les valeurs nutritionnelles sont recalculées depuis ces quantités arrondies. Les calories affichées sont celles des fiches alimentaires, et non une valeur reconstruite par 4/4/9.

Ces formules fournissent des estimations et ne constituent pas un avis médical ou diététique.

## Données nutritionnelles

Le catalogue central se trouve dans [`src/data/foods.ts`](./src/data/foods.ts). Chaque aliment conserve ses valeurs pour 100 g, son état de préparation et une référence vers la fiche source.

- Les fiches USDA FoodData Central SR Legacy utilisées sont identifiées par leur FDC ID; cette version de la base est publiée en avril 2018.
- Le riz basmati (disponible dans Ciqual pour le poids cuit sans sel) et le fromage blanc nature à 2–3 % MG proviennent d’ANSES-Ciqual, avec leur code de fiche.
- L’état retenu est explicite par aliment : sec/cru, cuit ou prêt à consommer. Les fibres sont indiquées uniquement lorsqu’une valeur chiffrée est disponible; pour le riz basmati Ciqual indique `< 0,5 g/100 g`, donc la carte du repas ne prétend pas disposer d’un total exact de fibres.
- Les valeurs USDA du poulet et de la dinde sélectionnés correspondent à des fiches avec solution ajoutée; cette nuance est affichée avec la préparation et la source.

## Architecture

- `src/domain/` : schémas Zod, types et moteur indépendant de React.
- `src/data/foods.ts` : catalogue alimentaire sourcé.
- `src/features/wizard/` et `src/features/result/` : stepper TanStack Form et résultats.
- `src/routes.tsx` : routes TanStack Router du parcours et du résultat.
- `vite.config.ts` : Vitest et génération du manifest/service worker PWA; les ressources compilées sont pré-cachées pour le parcours hors ligne.
- `src/domain/*.test.ts`, tests UI Vitest et `tests/e2e/` : calculs de référence, validation/navigation, génération, responsive, manifest et usage hors ligne.
