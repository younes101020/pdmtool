# PDMMaxing

Monorepo pour un hub d’applications autour de la musculation. Les applications sont des workspaces indépendants dans `apps/`.

## Applications

- [`apps/hub/`](./apps/hub/) — page d’accueil du hub.
- [`apps/pdmmaxing/`](./apps/pdmmaxing/) — MassMeal, le générateur de repas.
- [`apps/physiq/`](./apps/physiq/) — PHYSIQ, application PWA de programmes de musculation.
- [`apps/hub-api/`](./apps/hub-api/) — authentification Better Auth centralisée du hub.

## Développement

Installer pnpm (version indiquée dans `package.json`), puis depuis la racine :

```sh
pnpm install
pnpm dev
```

Cette commande démarre le hub sur `http://127.0.0.1:5174`, MassMeal sur `http://127.0.0.1:5173` et PHYSIQ web sur `http://127.0.0.1:5175`. Le hub ouvre les applications via `VITE_MASSMEAL_URL` et `VITE_PHYSIQ_URL`; ces variables peuvent pointer vers des déploiements distincts. Pour démarrer les apps séparément, utiliser `pnpm dev:hub`, `pnpm dev:massmeal` ou `pnpm dev:physiq`.

L’authentification centrale tourne sur `http://127.0.0.1:3100`. Copier `apps/hub-api/.env.example` vers `apps/hub-api/.env`, fournir une base PostgreSQL contenant les migrations Better Auth de PHYSIQ, puis démarrer avec `pnpm dev:hub-api`. Le frontend hub utilise `VITE_HUB_API_URL`.

Pour configurer les cibles du hub localement, copier `apps/hub/.env.example` vers `apps/hub/.env.local` et modifier les variables `VITE_MASSMEAL_URL` et `VITE_PHYSIQ_URL`. Les valeurs sont intégrées au build du hub.

PHYSIQ conserve sa structure interne `apps/physiq/apps/{web,api}` et `apps/physiq/packages/shared`, découverte comme workspaces pnpm depuis la racine. Ses services locaux peuvent nécessiter Docker Compose, PostgreSQL et les variables décrites dans [`apps/physiq/README.md`](./apps/physiq/README.md).

## Thèmes

Hub, pdmmaxing/MassMeal et PHYSIQ utilisent le package [`packages/theme/`](./packages/theme/) avec les modes Clair, Sombre et Système. La préférence est enregistrée sous la clé `pdmmaxing.theme` dans `localStorage`.

La préférence est synchronisée entre onglets/apps lorsque celles-ci sont servies depuis la même origine. En développement, les ports distincts sont des origines distinctes pour `localStorage`; utilisez un reverse proxy same-origin pour tester cette synchronisation. Les domaines séparés ne partagent pas `localStorage`.

## Vérifications

```sh
pnpm test
pnpm typecheck
pnpm lint
pnpm build
pnpm test:e2e
```

`pnpm test:e2e` lance les tests Playwright de MassMeal. Installer Chromium si nécessaire avec `pnpm --filter massmeal exec playwright install chromium`.
