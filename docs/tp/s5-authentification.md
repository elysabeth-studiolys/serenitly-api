# TP S5 : inscription, connexion et jetons

Jour 4 matin · 10 h 00 - 12 h 15 (pause incluse) · binôme

## Objectif

Un utilisateur crée un compte (avec son consentement pour les données de santé), se connecte, rafraîchit sa session et se déconnecte. `GET /api/me` répond seulement avec un jeton valide.

## Points de contrôle

| Heure | Où vous devez en être |
| --- | --- |
| 10 h 45 | Table `refresh_tokens`, `register` et `login` répondent, mot de passe haché (étapes 1 à 5) |
| 11 h 30 | `requireAuth` et `GET /api/me` marchent, un jeton modifié donne 401 (étapes 6 et 7) |
| 12 h 15 | Refresh avec rotation, logout, rate limit, commit (étapes 8 à 11) |

Si vous êtes en retard à 11 h 30, gardez refresh et logout pour la fin : ils ne bloquent pas le S6.

## Étapes

1. Installer : `pnpm add bcryptjs jose express-rate-limit`.
2. Ajouter le modèle `RefreshToken` (`id`, `userId`, `tokenHash` unique en `CHAR(64)`, `deviceName` facultatif, `expiresAt`, `revokedAt` facultatif, `createdAt`), relié à `User` en `Cascade`. Migration : `pnpm db:migrate --name refresh_tokens`, puis `pnpm prisma:generate`.
3. `src/lib/password.ts` : `hashPassword` (bcrypt, coût 12) et `verifyPassword(password, hash | undefined)`. Si l'email est inconnu, comparer quand même avec une empreinte factice : la réponse prend le même temps.
4. `src/lib/jwt.ts` avec jose :
   ```ts
   export function signAccessToken(user: { id: string }): Promise<string> {
     return new SignJWT({})
       .setProtectedHeader({ alg: 'HS256' })
       .setSubject(user.id)
       .setIssuer('serenitly-api')
       .setIssuedAt()
       .setExpirationTime(env.JWT_ACCESS_TTL) // 15m
       .sign(secret)
   }
   ```
   `verifyAccessToken` impose `algorithms: ['HS256']` et l'émetteur. Jeton expiré : 401 avec le code `TOKEN_EXPIRED` (l'app sait alors qu'elle doit rafraîchir).
   Le refresh token est une chaîne aléatoire (`randomBytes(48).toString('base64url')`). En base, on stocke son empreinte SHA-256.
5. Module `auth` :
   - `POST /api/auth/register` : `email` (normalisé en minuscules), `password` (12 à 128 caractères), `nickname` facultatif, `healthConsent` qui doit valoir `true` (`z.literal(true)`), `deviceName` facultatif. Crée l'utilisateur avec `healthConsentAt: new Date()` et `roles: ['ROLE_USER']`, renvoie 201 et une paire de jetons. Email déjà pris : 409.
   - `POST /api/auth/login` : même 401 `Identifiants invalides` si l'email est inconnu ou le mot de passe faux.
6. `src/middlewares/auth.ts` : `requireAuth` lit `Authorization: Bearer <jeton>`, vérifie le jeton et place `{ id }` dans `req.user` (déclaration de type globale pour Express).
7. Module `me` : `GET /api/me` et `PATCH /api/me` (le pseudo seulement), protégés par `requireAuth`. Jamais le hash du mot de passe dans la réponse.
8. `POST /api/auth/refresh` avec rotation :
   - refresh inconnu ou expiré : 401
   - refresh déjà révoqué : on révoque **toutes** les sessions de l'utilisateur, 401 `REFRESH_REUSED`
   - sinon : on révoque l'ancien et on renvoie une nouvelle paire
9. `POST /api/auth/logout` : révoque le refresh envoyé, 204.
10. Rate limit sur `register`, `login` et `refresh` : 20 requêtes par quart d'heure, puis 429.
11. Documenter le module dans Scalar (schéma de sécurité `bearerAuth`), puis commit `S5 : authentification`.

## Critères de réussite

- [ ] Inscription sans `healthConsent: true` : 400
- [ ] Mot de passe haché en base (commence par `$2`), refresh token stocké en SHA-256
- [ ] Mauvais mot de passe et email inconnu : exactement le même message
- [ ] `GET /api/me` sans jeton : 401 ; jeton modifié sur jwt.io : 401
- [ ] Un refresh réutilisé : 401 et toutes les sessions révoquées
- [ ] 21e tentative de connexion en un quart d'heure : 429
- [ ] Dans Scalar, le bouton « Authorize » accepte le jeton et `GET /api/me` répond

## Côté Flutter (pour Elysabeth)

L'app garde le refresh token dans le stockage sécurisé du téléphone (`flutter_secure_storage`, Keychain sur iOS). Quand une requête répond 401 `TOKEN_EXPIRED`, elle appelle `/api/auth/refresh` une fois, puis rejoue la requête.
