import { z } from 'zod'

export const ratingStatuses = ['pending', 'approved', 'rejected'] as const
export type RatingStatus = typeof ratingStatuses[number]

export type RatingRow = {
  id: string
  productId: string
  rating: number
  comment: string
  status: RatingStatus
  authorKey: string
  createdAt: Date
  updatedAt: Date
}

export type RatingSummary = { average: number; count: number }

export const ratingSubmissionInput = z.object({
  productId: z.string().trim().min(1).max(64),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional().default(''),
  website: z.string().trim().max(200).optional().default(''),
})

export const ratingModerationInput = z.object({
  id: z.string().trim().min(1).max(80),
  status: z.enum(['approved', 'rejected']),
})
