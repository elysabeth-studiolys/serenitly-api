import { body, err, idParam, ok, ref, toSchema } from '../../docs/helpers.js'
import { createFavoriteQuoteSchema, favoriteQuoteSchema } from './favorite-quotes.schema.js'

export const favoriteQuotesSchemas = {
  FavoriteQuote: toSchema(favoriteQuoteSchema, 'output'),
  CreateFavoriteQuote: toSchema(createFavoriteQuoteSchema, 'input'),
}

const notFound = err('Favori introuvable')

export const favoriteQuotesPaths = {
  '/api/favorite-quotes': {
    get: {
      tags: ['Citations favorites'],
      summary: 'Lister mes citations favorites',
      description: 'Favoris non retirés, du plus récent au plus ancien, avec le texte et l’auteur de chaque citation.',
      responses: { 200: ok('Favoris', { type: 'array', items: ref('FavoriteQuote') }) },
    },
    post: {
      tags: ['Citations favorites'],
      summary: 'Mettre une citation du catalogue en favori',
      description: '201 si le favori est créé. 200 si la citation avait été retirée des favoris : le favori est restauré.',
      requestBody: body('CreateFavoriteQuote'),
      responses: {
        200: ok('Favori restauré', ref('FavoriteQuote')),
        201: ok('Favori créé (en-tête Location)', ref('FavoriteQuote')),
        400: err('Données invalides'),
        404: err('Citation introuvable dans le catalogue'),
        409: err('Citation déjà en favori, ou id déjà utilisé'),
      },
    },
  },
  '/api/favorite-quotes/{id}': {
    parameters: [idParam('du favori')],
    get: { tags: ['Citations favorites'], summary: 'Lire un favori', responses: { 200: ok('Le favori', ref('FavoriteQuote')), 404: notFound } },
    delete: {
      tags: ['Citations favorites'],
      summary: 'Retirer une citation des favoris (suppression logique)',
      responses: { 204: { description: 'Favori retiré' }, 404: notFound },
    },
  },
}
