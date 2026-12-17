import { z } from 'zod'

export function toSchema(schema: z.ZodType, io: 'input' | 'output') {
  const { $schema: _ignored, ...jsonSchema } = z.toJSONSchema(schema, { io, unrepresentable: 'any' })
  return jsonSchema
}

export const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` })

export const json = (schema: object) => ({ content: { 'application/json': { schema } } })

export const ok = (description: string, schema: object) => ({ description, ...json(schema) })

export const err = (description: string) => ({ description, ...json(ref('Error')) })