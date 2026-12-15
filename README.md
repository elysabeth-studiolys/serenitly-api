# Serenitly API (starter)

API de sauvegarde et de synchronisation de **Serenitly**, l'application mobile de bien-être d'Elysabeth Patrigot. Projet fil rouge du module B3 DW Développement API.

Stack : Node.js, Express 5, TypeScript strict, Prisma, MariaDB (Docker Compose).

## Installation

Prérequis : Node.js 22 LTS, pnpm, Docker Desktop, VS Code, Postman.

```bash
pnpm install
cp .env.example .env
pnpm dev                 # http://localhost:3000/api/health
```

La base (`pnpm db:up`) sert à partir du palier S2. Adminer est disponible sur http://localhost:8080.

## Paliers

Les énoncés détaillés sont dans [docs/tp](docs/tp/README.md).

| Palier | Moment | Objectif |
| --- | --- | --- |
| S1 | J2 matin | `/api/health`, CRUD des citations en mémoire, collection Postman |
| S2 | J2 après-midi | MariaDB, schéma Prisma du MCD, règles de gestion, seed, citations en base |
| S3 | J3 matin | Validation Zod, documentation OpenAPI 3.1 avec Scalar sur `/api/docs` |
| S4 | J3 après-midi | Couches, erreurs centralisées, check-in paginé, Helmet, CORS, `.env` validé |
| S5 | J4 matin | Inscription (consentement santé), connexion, refresh avec rotation, `/api/me` |
| S6 | J4 après-midi | Propriété des données (BOLA), habitudes et suivis, droit à l'oubli |

## Règles du jeu

- TypeScript strict : pas de `any`.
- Aucun secret dans le dépôt : tout passe par `.env`.
- L'IA peut relire votre code ; vous devez pouvoir expliquer chaque ligne en soutenance.
