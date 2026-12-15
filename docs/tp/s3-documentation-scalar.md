# TP S3 : valider avec Zod et documenter avec Scalar

Jour 3 matin · 75 min · binôme

## Objectif

Les citations sont validées par des schémas Zod, et ces mêmes schémas produisent une documentation OpenAPI 3.1, affichée avec Scalar sur http://localhost:3000/api/docs.

## Étapes

1. Installer Scalar :
   ```bash
   pnpm add @scalar/express-api-reference
   ```
2. Créer `src/modules/quotes/quotes.schemas.ts` :
   - `quoteSchema` : ce que l'API renvoie (`id`, `quoteText`, `author`, `updatedAt`)
   - `createQuoteSchema` : `id` (UUID, facultatif), `quoteText` (1 à 500 caractères, `trim`), `author` (100 caractères maximum, `null` accepté, facultatif)
   - `updateQuoteSchema` : `createQuoteSchema` sans `id`, en `.partial()`
   - ajouter des exemples et descriptions avec `.meta({ example, description })`
3. Dans `src/lib/http.ts`, ajouter une fonction `validate` qui renvoie la donnée typée ou envoie une 400 avec le détail des champs :
   ```ts
   export function validate<T extends z.ZodType>(schema: T, data: unknown, res: Response): z.output<T> | null {
     const result = schema.safeParse(data)
     if (!result.success) {
       sendError(res, 400, 'BAD_REQUEST', 'Données invalides', z.flattenError(result.error))
       return null
     }
     return result.data
   }
   ```
4. Remplacer les vérifications à la main de `POST` et `PATCH /api/quotes` par `validate`.
5. Créer `src/docs/openapi.ts` : l'objet OpenAPI 3.1 (`info`, `tags`, `components.schemas`, `paths`). Les schémas viennent de Zod :
   ```ts
   function toSchema(schema: z.ZodType, io: 'input' | 'output') {
     const { $schema: _ignored, ...jsonSchema } = z.toJSONSchema(schema, { io, unrepresentable: 'any' })
     return jsonSchema
   }
   ```
   Documenter les 5 routes des citations et `/api/health`, avec toutes leurs réponses (200, 201, 204, 400, 404, 409).
6. Créer `src/docs/docs.routes.ts` et le monter dans `app.ts` avec `app.use('/api', docsRouter)` :
   ```ts
   docsRouter.get('/openapi.json', (_req, res) => res.json(openApiDocument))
   docsRouter.use('/docs', Scalar({ url: '/api/openapi.json', pageTitle: 'Serenitly API' }))
   ```
7. Ouvrir http://localhost:3000/api/docs, tester chaque route depuis Scalar (bouton « Test Request »).
8. Importer `http://localhost:3000/api/openapi.json` dans Postman : la collection se crée toute seule.
9. Commit `S3 : Zod et documentation Scalar`.

## Critères de réussite

- [ ] `quoteText` vide : 400 avec le détail du champ en erreur
- [ ] Un champ inconnu (`role`) envoyé dans le body n'arrive jamais en base
- [ ] `/api/openapi.json` renvoie une spécification OpenAPI 3.1
- [ ] `/api/docs` affiche les 6 routes, avec un exemple de body pour POST et PATCH
- [ ] Chaque route peut être testée depuis Scalar

## Pièges fréquents

- Mettre `.meta({ id: 'Quote' })` sur un schéma : `toJSONSchema` le déplace dans `$defs` et la référence devient invalide dans OpenAPI. Mettre `description` et `example`, pas `id`.
- Écrire le schéma de la doc à la main : il finit par ne plus correspondre au code. On le génère depuis Zod.
- Scalar charge son interface depuis un CDN : il faut une connexion Internet. Au jour 3 après-midi, Helmet bloquera ce script : monter les routes de documentation avant Helmet.
