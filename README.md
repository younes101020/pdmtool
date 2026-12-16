# PDMMaxing

Monorepo pour un hub d’applications autour de la musculation. Les applications sont des workspaces indépendants dans `apps/`.

## Applications

- [`apps/hub/`](./apps/hub/) — page d’accueil du hub.
- [`apps/pdmmaxing/`](./apps/pdmmaxing/) — MassMeal, le générateur de repas.

## Développement

Installer pnpm (version indiquée dans `package.json`), puis depuis la racine :

```sh
pnpm install
pnpm dev
```

Cette commande démarre le hub sur `http://127.0.0.1:5174` et MassMeal sur `http://127.0.0.1:5173`. Le hub ouvre MassMeal via `VITE_MASSMEAL_URL`; cette variable peut être définie pour pointer vers un déploiement distinct. Pour démarrer les apps séparément, utiliser `pnpm dev:hub` ou `pnpm dev:massmeal`.

Pour configurer la cible du hub localement, copier `apps/hub/.env.example` vers `apps/hub/.env.local` et modifier `VITE_MASSMEAL_URL`. La valeur est intégrée au build du hub.

## Vérifications

```sh
pnpm test
pnpm typecheck
pnpm lint
pnpm build
pnpm test:e2e
```

`pnpm test:e2e` lance les tests Playwright de MassMeal. Installer Chromium si nécessaire avec `pnpm --filter massmeal exec playwright install chromium`.
