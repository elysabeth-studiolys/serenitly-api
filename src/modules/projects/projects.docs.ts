import { body, err, idParam, ok, ref, toSchema } from '../../docs/helpers.js'
import { createProjectSchema, projectSchema, projectWithTasksSchema, updateProjectSchema } from './projects.schema.js'

export const projectsSchemas = {
  Project: toSchema(projectSchema, 'output'),
  ProjectWithTasks: toSchema(projectWithTasksSchema, 'output'),
  CreateProject: toSchema(createProjectSchema, 'input'),
  UpdateProject: toSchema(updateProjectSchema, 'input'),
}

const notFound = err('Projet introuvable')

export const projectsPaths = {
  '/api/projects': {
    get: {
      tags: ['Projets'],
      summary: 'Lister mes projets',
      description: 'Projets non supprimés, du plus récent au plus ancien, sans leurs tâches.',
      responses: { 200: ok('Projets', { type: 'array', items: ref('Project') }) },
    },
    post: {
      tags: ['Projets'],
      summary: 'Créer un projet',
      requestBody: body('CreateProject'),
      responses: {
        201: ok('Projet créé (en-tête Location)', ref('Project')),
        400: err('Données invalides'),
        409: err('Un projet avec cet id existe déjà'),
      },
    },
  },
  '/api/projects/{id}': {
    parameters: [idParam('du projet')],
    get: {
      tags: ['Projets'],
      summary: 'Lire un projet avec ses tâches',
      responses: { 200: ok('Le projet et ses tâches', ref('ProjectWithTasks')), 404: notFound },
    },
    patch: {
      tags: ['Projets'],
      summary: 'Modifier un projet',
      description: 'Seuls les champs envoyés changent. dueDate à null efface l’échéance.',
      requestBody: body('UpdateProject'),
      responses: { 200: ok('Projet modifié', ref('Project')), 400: err('Données invalides'), 404: notFound },
    },
    delete: {
      tags: ['Projets'],
      summary: 'Supprimer un projet et ses tâches (suppression logique)',
      responses: { 204: { description: 'Projet et tâches supprimés' }, 404: notFound },
    },
  },
}
