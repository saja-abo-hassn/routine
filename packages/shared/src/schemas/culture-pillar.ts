import { z } from 'zod';

export const BookStatusSchema = z.enum(['reading', 'want_to_read', 'completed']);
export const ArticleStatusSchema = z.enum(['want_to_read', 'completed']);
export const PodcastStatusSchema = z.enum(['to_listen', 'completed']);

export const CreateBookSchema = z
  .object({
    title: z.string().trim().min(1).max(180),
    author: z.string().trim().min(1).max(120),
    status: BookStatusSchema.default('want_to_read'),
    totalPages: z.number().int().min(1).max(10000),
    currentPage: z.number().int().min(0).max(10000).default(0),
    category: z.string().trim().max(80).optional(),
  })
  .refine((data) => data.currentPage <= data.totalPages, {
    path: ['currentPage'],
    message: 'Current page cannot exceed total pages',
  });

export const UpdateBookSchema = z
  .object({
    title: z.string().trim().min(1).max(180).optional(),
    author: z.string().trim().min(1).max(120).optional(),
    status: BookStatusSchema.optional(),
    totalPages: z.number().int().min(1).max(10000).optional(),
    currentPage: z.number().int().min(0).max(10000).optional(),
    category: z.string().trim().max(80).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided',
  })
  .refine(
    (data) =>
      data.currentPage === undefined ||
      data.totalPages === undefined ||
      data.currentPage <= data.totalPages,
    {
      path: ['currentPage'],
      message: 'Current page cannot exceed total pages',
    },
  );

export const AddBookTakeawaySchema = z.object({
  content: z.string().trim().min(1).max(1500),
  pageNumber: z.number().int().min(1).max(10000).optional(),
});

export const CreateArticleSchema = z.object({
  title: z.string().trim().min(1).max(200),
  url: z.url('Please provide a valid URL').optional(),
  source: z.string().trim().max(120).optional(),
  status: ArticleStatusSchema.default('want_to_read'),
  notes: z.string().trim().max(1500).optional(),
});

export const UpdateArticleSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    url: z.url('Please provide a valid URL').nullable().optional(),
    source: z.string().trim().max(120).nullable().optional(),
    status: ArticleStatusSchema.optional(),
    notes: z.string().trim().max(1500).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided',
  });

export const CreatePodcastSchema = z.object({
  showName: z.string().trim().min(1).max(140),
  episodeTitle: z.string().trim().min(1).max(200),
  episodeUrl: z.url('Please provide a valid URL').optional(),
  status: PodcastStatusSchema.default('to_listen'),
  durationMinutes: z.number().int().min(1).max(600).optional(),
  takeaways: z.string().trim().max(2000).optional(),
});

export const UpdatePodcastSchema = z
  .object({
    showName: z.string().trim().min(1).max(140).optional(),
    episodeTitle: z.string().trim().min(1).max(200).optional(),
    episodeUrl: z.url('Please provide a valid URL').nullable().optional(),
    status: PodcastStatusSchema.optional(),
    durationMinutes: z.number().int().min(1).max(600).nullable().optional(),
    takeaways: z.string().trim().max(2000).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided',
  });

export type BookStatus = z.infer<typeof BookStatusSchema>;
export type ArticleStatus = z.infer<typeof ArticleStatusSchema>;
export type PodcastStatus = z.infer<typeof PodcastStatusSchema>;
export type CreateBookInput = z.infer<typeof CreateBookSchema>;
export type UpdateBookInput = z.infer<typeof UpdateBookSchema>;
export type AddBookTakeawayInput = z.infer<typeof AddBookTakeawaySchema>;
export type CreateArticleInput = z.infer<typeof CreateArticleSchema>;
export type UpdateArticleInput = z.infer<typeof UpdateArticleSchema>;
export type CreatePodcastInput = z.infer<typeof CreatePodcastSchema>;
export type UpdatePodcastInput = z.infer<typeof UpdatePodcastSchema>;
