import { Router } from 'express';
import { Scalar } from '@scalar/express-api-reference';
import { openApiDocument } from './openapi.js';

export const docsRouter = Router();

docsRouter.use('/docs', Scalar({ url: '/api/openapi.json', pageTitle: 'Serenitly API' }))
docsRouter.get('/openapi.json', (_req, res) => res.json(openApiDocument))