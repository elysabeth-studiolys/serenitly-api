# TP S2 : le MCD Serenitly devient une base MariaDB

Jour 2 après-midi · 14 h 00 - 16 h 15 (pause incluse) · binôme

## Objectif

Toute la base Serenitly existe dans MariaDB, avec ses règles de gestion, des données de démonstration, et les citations du S1 sont maintenant stockées en base.

## Points de contrôle

| Heure | Où vous devez en être |
| --- | --- |
| 14 h 30 | MariaDB tourne, Adminer s'ouvre (étapes 1 et 2) |
| 15 h 15 | Les 9 modèles sont écrits, migration `init` appliquée (étapes 3 et 4) |
| 16 h 00 | CHECK, client Prisma, seed, citations en base (étapes 5 à 8) |

## Étapes

1. Lancer la base : `pnpm db:up`, puis `docker ps` (le conteneur `db` doit être `healthy`).
2. Ouvrir Adminer sur http://localhost:8080 : système MySQL, serveur `db`, utilisateur `root`, mot de passe `root_dev_password`, base `serenitly`.
3. Écrire les 9 modèles du MCD dans `prisma/schema.prisma` en suivant ces règles :
   - noms de tables au pluriel en snake_case avec `@@map`, colonnes en snake_case avec `@map`
   - `id String @id @db.Char(36)`, **sans** `@default` : c'est l'app qui fournit l'UUID
   - sur chaque modèle : `createdAt` (`@default(now())`), `updatedAt` (`@default(now())`), `serverUpdatedAt` (`@updatedAt`), `deletedAt` (optionnel)
   - types : `@db.Date` pour les jours, `@db.TinyInt` pour les notes, `Json` pour `tags` et `roles`, des `enum` pour `metricType` et `priority`
   - relations vers `User` en `onDelete: Cascade` (droit à l'oubli)
   - **exception** : `Task` vers `Project` en `onDelete: Restrict, onUpdate: Restrict` (voir l'étape 5)
   - unicité : `@@unique([userId, date])` (check-in), `@@unique([habitId, date])` (suivi), `@@unique([userId, quoteText])` (citation)
4. Créer la migration et le client :
   ```bash
   pnpm db:migrate --name init
   pnpm prisma:generate
   ```
   Vérifier les 9 tables dans Adminer.
5. Créer une migration vide pour les règles que Prisma ne sait pas écrire :
   ```bash
   pnpm db:migrate --create-only --name regles_de_gestion
   ```
   Écrire dans le fichier créé :
   ```sql
   ALTER TABLE `mood_entries` ADD CONSTRAINT `mood_entries_scores_range`
     CHECK (`mood` BETWEEN 0 AND 10 AND `motivation` BETWEEN 0 AND 10 AND `sleep` BETWEEN 0 AND 10);

   ALTER TABLE `tasks` ADD CONSTRAINT `tasks_project_or_due_date`
     CHECK (`project_id` IS NOT NULL OR `due_date` IS NOT NULL);

   ALTER TABLE `journal_entries` ADD CONSTRAINT `journal_entries_tags_array`
     CHECK (JSON_TYPE(`tags`) = 'ARRAY');
   ```
   Puis `pnpm db:migrate`. Si MariaDB répond l'erreur 1901 sur `tasks`, la relation `Task` vers `Project` est encore en `Cascade` : la passer en `Restrict` (étape 3).
6. Créer `src/lib/prisma.ts` : un client Prisma avec l'adaptateur MariaDB, exporté pour toute l'application :
   ```ts
   import { PrismaMariaDb } from '@prisma/adapter-mariadb'
   import { PrismaClient } from '../generated/prisma/client.js'

   export const prisma = new PrismaClient({ adapter: new PrismaMariaDb(process.env.DATABASE_URL!) })
   ```
7. Écrire `prisma/seed.ts` : l'utilisatrice de démo `00000000-0000-4000-8000-000000000001` avec une semaine de check-ins, deux entrées de journal, deux citations, deux habitudes, un projet et ses tâches. Lancer `pnpm db:seed`.
8. Remplacer le tableau du S1 par Prisma dans `quotes.routes.ts` (handlers `async`, Express 5 transmet les erreurs au gestionnaire d'erreurs) :
   - toutes les citations appartiennent à l'utilisatrice de démo (`DEMO_USER_ID`, remplacé par l'utilisateur du jeton au jour 4)
   - `GET` filtre `deletedAt: null` et renvoie seulement `id`, `quoteText`, `author`, `updatedAt` (`select`)
   - `POST` accepte un `id` fourni par l'app, sinon `crypto.randomUUID()`
   - citation en double : 409 (erreur Prisma `P2002`)
   - `DELETE` remplit `deletedAt` au lieu d'effacer la ligne
9. Commit `S2 : MariaDB et Prisma`.

## Critères de réussite

- [ ] Les 9 tables sont visibles dans Adminer
- [ ] Un 2e check-in le même jour pour le même utilisateur est refusé
- [ ] Une note de 11 est refusée par la base
- [ ] Une tâche sans projet et sans échéance est refusée par la base
- [ ] `POST /api/quotes` avec une citation déjà en favori : 409
- [ ] Après `DELETE`, la citation n'apparaît plus dans `GET`, mais la ligne existe encore en base

## Pièges fréquents

- Docker Desktop n'est pas lancé : `pnpm db:up` échoue.
- Oublier `pnpm prisma:generate` après une migration : les types du client ne connaissent pas les nouveaux modèles.
- Mettre `@default(uuid())` sur les id : l'app ne pourrait plus créer d'enregistrement hors ligne avec son propre id.
- `docker compose down -v` supprime le volume : toutes les données et le compte `serenitly_api` disparaissent (ils sont recréés au prochain démarrage).
