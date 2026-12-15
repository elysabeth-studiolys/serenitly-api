# TP S4 : une API rangée, qui gère ses erreurs et se défend

Jour 3 après-midi · 2 h 15 (pause incluse) · binôme

## Objectif

Le code est découpé en couches (routes, contrôleur, service), toutes les erreurs passent par un seul gestionnaire, le check-in quotidien (`MoodEntry`) a son CRUD paginé, et l'API applique les protections de base : `.env` validé, Helmet, CORS, taille du body limitée.

## Points de contrôle

| Heure | Où vous devez en être |
| --- | --- |
| 14 h 30 | `AppError`, `parse` et le gestionnaire d'erreurs centralisé (étapes 1 à 3) |
| 15 h 15 | Citations découpées en routes / contrôleur / service (étape 4) |
| 16 h 00 | CRUD `/api/mood-entries` paginé et documenté (étapes 5 et 6) |
| 16 h 15 | `.env` validé, Helmet, CORS, commit (étapes 7 à 9) |

## Étapes

1. `src/lib/errors.ts` : la classe `AppError(status, code, message, details?)` et les raccourcis `badRequest`, `unauthorized`, `notFound`, `conflict`, plus `isUniqueViolation` (code Prisma `P2002`).
2. `src/lib/validation.ts` : `parse(schema, data)` qui renvoie la donnée typée ou **lève** une `badRequest` détaillée. Ajouter `idParams` (`z.object({ id: z.uuid() })`), `paginationQuery` (page ≥ 1, limit de 1 à 100), `skipTake`, `paginate`, et `toDate` / `toDay` pour les colonnes DATE.
3. `src/middlewares/error-handler.ts` : `AppError` → son statut et `{ error: { code, message, details } }` ; erreur 4xx d'Express (JSON invalide, body trop gros) → son statut ; le reste → 500 sans stack trace. Ajouter un `notFoundHandler` pour les routes inconnues. Les deux en dernier dans `app.ts`.
4. Découper les citations :
   - `quotes.routes.ts` : URL et méthode seulement
   - `quotes.controller.ts` : `parse` des params et du body, appel du service, statut HTTP
   - `quotes.service.ts` : Prisma et règles métier, **sans** `req` ni `res`. Une citation absente : `throw notFound('Citation')`
5. Module `mood-entries` (check-in), sur le même modèle :
   - `date` au format `AAAA-MM-JJ` (`z.iso.date()`), notes entières de 0 à 10
   - `GET /api/mood-entries?from=&to=&page=&limit=` : réponse `{ data, meta: { page, limit, total, totalPages } }`
   - 2e check-in le même jour : 409 (contrainte `@@unique([userId, date])`)
   - `PATCH` modifie seulement les notes, `DELETE` en suppression logique
6. Documenter le module dans Scalar : un fichier `mood-entries.docs.ts` par module, assemblés dans `openapi.ts`.
7. `src/config/env.ts` : valider `process.env` avec Zod au démarrage (`DATABASE_URL`, `JWT_SECRET` de 32 caractères minimum, `PORT`, `CORS_ORIGINS`). Variable manquante : message clair et arrêt.
8. Dans `app.ts`, dans cet ordre : logger, routes de documentation, `helmet()`, `cors({ origin: env.CORS_ORIGINS })`, `express.json({ limit: '100kb' })`, les routes, `notFoundHandler`, `errorHandler`.
9. Commit `S4 : couches, erreurs et sécurité`.

## Critères de réussite

- [ ] Aucun `req` ni `res` dans les services
- [ ] Une note de 11 : 400 avec le détail du champ `mood`
- [ ] Un id qui n'est pas un UUID : 400 (pas 500)
- [ ] `limit=500` : 400
- [ ] Route inconnue : 404 en JSON
- [ ] Body de plus de 100 ko : 413
- [ ] Les réponses portent les en-têtes de Helmet (`X-Content-Type-Options: nosniff`), et plus `X-Powered-By`
- [ ] `/api/docs` s'affiche toujours (monté avant Helmet)
- [ ] L'API refuse de démarrer sans `JWT_SECRET`

## Pièges fréquents

- Le gestionnaire d'erreurs déclaré avant les routes : il ne reçoit rien.
- Helmet monté avant `/api/docs` : la page Scalar reste blanche (CSP).
- `CORS_ORIGINS="*"` : inutilement ouvert. L'app Flutter n'est pas concernée par CORS, seuls les navigateurs le sont.
- Oublier `z.coerce` sur la query : `"2"` n'est pas un nombre.
