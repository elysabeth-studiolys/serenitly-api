import { body, err, noToken, ok, ref, toSchema } from '../../docs/helpers.js'
import { loginSchema, refreshSchema, registerSchema, tokensSchema } from './auth.schemas.js'

export const authSchemas = {
  Register: toSchema(registerSchema, 'input'),
  Login: toSchema(loginSchema, 'input'),
  Refresh: toSchema(refreshSchema, 'input'),
  Tokens: toSchema(tokensSchema, 'output'),
}

const tooMany = err('Plus de 20 requêtes en 15 minutes depuis cette adresse', 'TOO_MANY_REQUESTS')

// Routes publiques (security: []), sauf logout-all
export const authPaths = {
  '/api/auth/register': {
    post: {
      tags: ['Authentification'],
      summary: 'Créer un compte',
      description: 'healthConsent doit valoir true. Renvoie directement une paire de jetons.',
      security: [],
      requestBody: body('Register'),
      responses: {
        201: ok('Compte créé', ref('Tokens')),
        400: err('Données invalides, ou consentement absent'),
        409: err('Un compte existe déjà avec cet e-mail', 'CONFLICT'),
        429: tooMany,
      },
    },
  },
  '/api/auth/login': {
    post: {
      tags: ['Authentification'],
      summary: 'Se connecter',
      security: [],
      requestBody: body('Login'),
      responses: {
        200: ok('Connexion réussie', ref('Tokens')),
        400: err('Données invalides'),
        401: err('Identifiants invalides (même réponse si l’e-mail est inconnu ou le mot de passe faux)', 'INVALID_CREDENTIALS'),
        429: tooMany,
      },
    },
  },
  '/api/auth/refresh': {
    post: {
      tags: ['Authentification'],
      summary: 'Rafraîchir la session',
      description: 'Rotation : le refresh token envoyé est révoqué et remplacé. Un refresh token réutilisé révoque toutes les sessions.',
      security: [],
      requestBody: body('Refresh'),
      responses: {
        200: ok('Nouvelle paire de jetons', ref('Tokens')),
        401: err('Refresh token invalide, expiré ou réutilisé', 'REFRESH_INVALID', 'REFRESH_EXPIRED', 'REFRESH_REUSED'),
        429: tooMany,
      },
    },
  },
  '/api/auth/logout': {
    post: {
      tags: ['Authentification'],
      summary: 'Se déconnecter de cet appareil',
      description: 'Révoque le refresh token envoyé.',
      security: [],
      requestBody: body('Refresh'),
      responses: { 204: { description: 'Session fermée' }, 400: err('Données invalides') },
    },
  },
  '/api/auth/logout-all': {
    post: {
      tags: ['Authentification'],
      summary: 'Se déconnecter de tous les appareils',
      description: 'Révoque tous les refresh tokens du compte. L’access token en cours reste valide jusqu’à son expiration (15 minutes au plus).',
      responses: { 204: { description: 'Toutes les sessions sont fermées' }, 401: noToken },
    },
  },
}
