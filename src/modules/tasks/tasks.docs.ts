import { body, err, idParam, ok, ref, toSchema } from '../../docs/helpers.js'
import { createTaskSchema, taskSchema, updateTaskSchema } from './tasks.schema.js'

export const tasksSchemas = {
  Task: toSchema(taskSchema, 'output'),
  CreateTask: toSchema(createTaskSchema, 'input'),
  UpdateTask: toSchema(updateTaskSchema, 'input'),
}

const notFound = err('Tâche introuvable')

export const tasksPaths = {
  '/api/tasks': {
    get: {
      tags: ['Tâches'],
      summary: 'Lister mes tâches',
      description: 'Tâches non supprimées, de la plus récente à la plus ancienne.',
      parameters: [
        {
          name: 'projectId',
          in: 'query',
          description: 'UUID d’un projet pour ses tâches, ou none pour les tâches sans projet. Absent : toutes les tâches.',
          schema: { oneOf: [{ type: 'string', format: 'uuid' }, { type: 'string', enum: ['none'] }] },
        },
      ],
      responses: { 200: ok('Tâches', { type: 'array', items: ref('Task') }), 400: err('projectId invalide') },
    },
    post: {
      tags: ['Tâches'],
      summary: 'Créer une tâche',
      description: 'Sans projectId, la tâche est une tâche simple.',
      requestBody: body('CreateTask'),
      responses: {
        201: ok('Tâche créée (en-tête Location)', ref('Task')),
        400: err('Données invalides, ou projet introuvable'),
        409: err('Une tâche avec cet id existe déjà'),
      },
    },
  },
  '/api/tasks/{id}': {
    parameters: [idParam('de la tâche')],
    get: { tags: ['Tâches'], summary: 'Lire une tâche', responses: { 200: ok('La tâche', ref('Task')), 404: notFound } },
    patch: {
      tags: ['Tâches'],
      summary: 'Modifier une tâche',
      description: 'Seuls les champs envoyés changent. projectId à null détache la tâche de son projet, dueDate à null efface l’échéance.',
      requestBody: body('UpdateTask'),
      responses: { 200: ok('Tâche modifiée', ref('Task')), 400: err('Données invalides, ou projet introuvable'), 404: notFound },
    },
    delete: {
      tags: ['Tâches'],
      summary: 'Supprimer une tâche (suppression logique)',
      responses: { 204: { description: 'Tâche supprimée' }, 404: notFound },
    },
  },
}
