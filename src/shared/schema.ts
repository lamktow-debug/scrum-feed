// Schema zod cho kho nội dung. Mỗi file src/content/*.json (trừ concepts.json) là một mảng Card.
import { z } from 'zod'

export const sourceSchema = z
  .object({
    page: z.number().int().min(2).max(15),
    quote: z.string().min(12).max(220)
  })
  .strict()

const idOf = (prefix: string) => new RegExp(`^${prefix}-[a-z0-9]+(-[a-z0-9]+)*-\\d{3}$`)
const text = z.string().trim().min(1)
const difficulty = z.union([z.literal(1), z.literal(2), z.literal(3)])

export const conceptCardSchema = z
  .object({
    id: z.string().regex(idOf('c')),
    type: z.literal('concept'),
    conceptId: text,
    difficulty,
    title: text.max(80),
    body: text,
    source: sourceSchema,
    hook: text.optional(),
    nextId: text.optional()
  })
  .strict()

export const didYouKnowCardSchema = z
  .object({
    id: z.string().regex(idOf('d')),
    type: z.literal('didyouknow'),
    conceptId: text,
    difficulty,
    title: text.max(80),
    body: text,
    source: sourceSchema,
    hook: text.optional(),
    nextId: text.optional()
  })
  .strict()

export const mythCardSchema = z
  .object({
    id: z.string().regex(idOf('m')),
    type: z.literal('myth'),
    conceptId: text,
    difficulty,
    myth: text,
    truth: text,
    source: sourceSchema
  })
  .strict()

export const quizCardSchema = z
  .object({
    id: z.string().regex(idOf('q')),
    type: z.literal('quiz'),
    conceptId: text,
    difficulty,
    question: text,
    options: z
      .array(
        z
          .object({ text, correct: z.boolean(), why: text.optional() })
          .strict()
      )
      .length(4),
    explanation: text,
    source: sourceSchema
  })
  .strict()

export const scenarioCardSchema = z
  .object({
    id: z.string().regex(idOf('s')),
    type: z.literal('scenario'),
    conceptId: text,
    difficulty,
    title: text.max(80),
    situation: text,
    options: z
      .array(z.object({ text, feedback: text, best: z.boolean() }).strict())
      .min(3)
      .max(4),
    bookSays: text,
    source: sourceSchema
  })
  .strict()

export const outsideCardSchema = z
  .object({
    id: z.string().regex(idOf('o')),
    type: z.literal('outside'),
    conceptId: text,
    difficulty,
    title: text.max(80),
    body: text,
    example: text
  })
  .strict()

export const cardSchema = z.discriminatedUnion('type', [
  conceptCardSchema,
  didYouKnowCardSchema,
  mythCardSchema,
  quizCardSchema,
  scenarioCardSchema,
  outsideCardSchema
])

export const cardsFileSchema = z.array(cardSchema)

export const conceptsFileSchema = z.object({
  groups: z.array(z.object({ id: text, name: text }).strict()),
  concepts: z.array(
    z
      .object({
        id: text,
        name: text,
        group: text,
        pages: z.array(z.number().int()),
        summary: text,
        outside: z.boolean().optional()
      })
      .strict()
  )
})
