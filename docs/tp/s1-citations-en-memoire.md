# TP S1 : Serenitly répond, citations en mémoire

Jour 2 matin · 90 min · binôme

## Objectif

Une API Express qui répond à `/api/health` et gère les citations favorites (`FavoriteQuote`) dans un tableau en mémoire. La base MariaDB arrive au palier S2.

## Étapes

1. Cloner le starter, installer, lancer :
   ```bash
   git clone <url-du-starter> serenitly-api
   cd serenitly-api
   pnpm install
   cp .env.example .env
   pnpm dev
   ```
2. Ouvrir http://localhost:3000/api/health : la réponse doit être `{ "status": "ok" }`. Lire `src/app.ts` et `src/server.ts`.
3. Créer `src/modules/quotes/quotes.store.ts` avec le type et le tableau :
   ```ts
   export type Quote = {
     id: string
     quoteText: string
     author: string | null
   }

   export const quotes: Quote[] = []
   ```
4. Créer `src/lib/http.ts` avec une fonction qui envoie les erreurs au même format :
   ```ts
   import type { Response } from 'express'

   export function sendError(res: Response, status: number, code: string, message: string): void {
     res.status(status).json({ error: { code, message } })
   }
   ```
5. Créer `src/modules/quotes/quotes.routes.ts` avec un `Router()`, puis le brancher dans `src/app.ts` :
   ```ts
   app.use('/api/quotes', quotesRouter)
   ```

   | Méthode | URL | Succès | Erreurs |
   | --- | --- | --- | --- |
   | GET | `/api/quotes` | 200 + tableau | |
   | POST | `/api/quotes` | 201 + citation + en-tête `Location` | 400 si `quoteText` manque |
   | GET | `/api/quotes/:id` | 200 + citation | 404 |
   | PATCH | `/api/quotes/:id` | 200 + citation modifiée | 404, 400 |
   | DELETE | `/api/quotes/:id` | 204 sans body | 404 |

6. Écrire un middleware `logger` (méthode, URL, statut, durée) dans `src/middlewares/logger.ts`.
7. Écrire un gestionnaire d'erreurs simple dans `src/middlewares/error-handler.ts`, déclaré en dernier : JSON invalide → 400, le reste → 500. Il sera complété demain.
8. Créer une collection Postman `Serenitly` avec une variable `{{baseUrl}}` et les 5 requêtes. L'exporter dans `postman/serenitly.postman_collection.json`.
9. Commit `S1 : citations en mémoire`.

## Aide TypeScript

```ts
// Typer les paramètres de l'URL : req.params.id est une string
quotesRouter.get('/:id', (req: Request<{ id: string }>, res: Response) => {
  const quote = quotes.find((q) => q.id === req.params.id)
  if (!quote) {
    sendError(res, 404, 'NOT_FOUND', 'Citation introuvable')
    return
  }
  res.json(quote)
})

// POST : 201 + Location
res.status(201).location(`/api/quotes/${quote.id}`).json(quote)
```

Vérifier le body sans `any` :

```ts
const body: unknown = req.body
if (typeof body !== 'object' || body === null || !('quoteText' in body) || typeof body.quoteText !== 'string') {
  sendError(res, 400, 'BAD_REQUEST', 'quoteText est obligatoire')
  return
}
```

## Critères de réussite

- [ ] `POST /api/quotes` renvoie 201, la citation et `Location: /api/quotes/<id>`
- [ ] Citation inconnue : 404
- [ ] `quoteText` manquant ou JSON invalide : 400
- [ ] `DELETE` renvoie 204 sans body, un 2e `DELETE` renvoie 404
- [ ] Le log affiche la durée de chaque requête
- [ ] La collection Postman est dans le dépôt

## Pièges fréquents

- Oublier `app.use(express.json())` : `req.body` vaut `undefined`.
- Oublier `return` après une réponse d'erreur : Express tente de répondre deux fois.
- Un middleware qui n'appelle pas `next()` : la requête reste bloquée.
- Les données disparaissent quand `pnpm dev` redémarre : normal, la base arrive cet après-midi.
