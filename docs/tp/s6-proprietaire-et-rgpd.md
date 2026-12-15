# TP S6 : chaque donnée a un propriétaire

Jour 4 après-midi · 14 h 00 - 16 h 30 (pause incluse) · binôme

## Objectif

Toutes les données personnelles demandent un jeton, et chacun ne voit, ne modifie et ne supprime que les siennes. Les habitudes et leur suivi jour par jour sont disponibles. Un utilisateur peut supprimer son compte et toutes ses données.

## Points de contrôle

| Heure | Où vous devez en être |
| --- | --- |
| 14 h 45 | `requireAuth` sur citations et check-in, `DEMO_USER_ID` supprimé (étapes 1 et 2) |
| 15 h 45 | Module habitudes avec le suivi jour par jour (étape 3) |
| 16 h 15 | `DELETE /api/me` et `logout-all` (étapes 4 et 5) |
| 16 h 20 | 10 minutes de tests croisés : chaque binôme tente un BOLA chez l'autre |

## Étapes

1. `currentUserId(req)` renvoie `req.user.id`, ou lève une 401 si `requireAuth` n'est pas passé. Supprimer `DEMO_USER_ID`.
2. Mettre `router.use(requireAuth)` au début des routes citations et check-in. Vérifier que **chaque** requête Prisma filtre sur `userId` :
   ```ts
   const quote = await prisma.favoriteQuote.findFirst({ where: { id, userId, deletedAt: null } })
   if (!quote) throw notFound('Citation') // 404, même si elle existe chez quelqu'un d'autre
   ```
   L'`userId` vient toujours du jeton, jamais du body.
3. Module `habits` :
   - CRUD `/api/habits` (nom de 1 à 100 caractères, suppression logique)
   - `GET /api/habits/:id/completions?from=&to=` : les suivis d'une habitude
   - `PUT /api/habits/:id/completions/:date` avec `{ isCompleted }` : crée le suivi du jour (201) ou le met à jour (200). Idempotent : appeler deux fois donne le même résultat.
   - Les suivis n'ont pas de `userId` : on vérifie d'abord que l'habitude appartient à l'utilisateur. Sinon 404.
4. `DELETE /api/me` : droit à l'oubli. Dans une transaction, supprimer d'abord les tâches de l'utilisateur (relation `Task` vers `Project` en `Restrict`), puis l'utilisateur. Tout le reste part en cascade, refresh tokens compris. Réponse 204.
5. `POST /api/auth/logout-all` (avec jeton) : révoque toutes les sessions de l'utilisateur, 204.
6. Mettre à jour la doc Scalar (sécurité par défaut sur toutes les routes, `security: []` sur la santé et l'authentification), puis commit `S6 : propriété et RGPD`.

## Critères de réussite

- [ ] Citations, check-in et habitudes sans jeton : 401
- [ ] Tom ne voit pas les citations de Léa, et reçoit 404 sur une citation de Léa en lecture, modification et suppression
- [ ] Tom ne peut ni lire ni cocher les suivis d'une habitude de Léa : 404
- [ ] Deux `PUT` sur le même jour : 201 puis 200, même id
- [ ] Après `DELETE /api/me`, il ne reste aucune ligne de l'utilisateur en base, et les données des autres sont intactes
- [ ] Après `logout-all`, les anciens refresh tokens sont refusés

## Pièges fréquents

- Vérifier seulement le jeton : être connecté ne donne pas le droit de lire les données d'un autre (BOLA, faille numéro un des API).
- Répondre 403 au lieu de 404 : on confirme à l'attaquant que la donnée existe.
- Prendre `userId` dans le body : n'importe qui peut écrire chez un autre.
- Supprimer l'utilisateur avant ses tâches : MariaDB refuse (erreur de clé étrangère).
