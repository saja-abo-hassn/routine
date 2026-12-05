import { Schema, model, type Document, type Types } from 'mongoose';
import type { ArticleStatus, BookStatus, PodcastStatus } from '@routine/shared';

export interface BookTakeawaySubdoc {
  id: string;
  content: string;
  pageNumber: number | null;
  createdAt: Date;
}

export interface BookDocument extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  title: string;
  author: string;
  status: BookStatus;
  totalPages: number;
  currentPage: number;
  category: string | null;
  takeaways: BookTakeawaySubdoc[];
  startedAt: Date | null;
  finishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const BookTakeawaySchema = new Schema<BookTakeawaySubdoc>(
  {
    id: { type: String, required: true },
    content: { type: String, required: true, trim: true, maxlength: 1500 },
    pageNumber: { type: Number, default: null, min: 1 },
    createdAt: { type: Date, required: true },
  },
  { _id: false },
);

const BookSchema = new Schema<BookDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    author: { type: String, required: true, trim: true, maxlength: 120 },
    status: { type: String, enum: ['reading', 'want_to_read', 'completed'], default: 'want_to_read' },
    totalPages: { type: Number, required: true, min: 1, max: 10000 },
    currentPage: { type: Number, default: 0, min: 0 },
    category: { type: String, default: null, maxlength: 80 },
    takeaways: { type: [BookTakeawaySchema], default: [] },
    startedAt: { type: Date, default: null },
    finishedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

BookSchema.index({ userId: 1, status: 1, updatedAt: -1 });

export interface ArticleDocument extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  title: string;
  url: string | null;
  source: string | null;
  status: ArticleStatus;
  notes: string | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const ArticleSchema = new Schema<ArticleDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    url: { type: String, default: null, maxlength: 500 },
    source: { type: String, default: null, maxlength: 120 },
    status: { type: String, enum: ['want_to_read', 'completed'], default: 'want_to_read' },
    notes: { type: String, default: null, maxlength: 1500 },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

ArticleSchema.index({ userId: 1, status: 1, createdAt: -1 });

export interface PodcastDocument extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  showName: string;
  episodeTitle: string;
  episodeUrl: string | null;
  status: PodcastStatus;
  durationMinutes: number | null;
  takeaways: string | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const PodcastSchema = new Schema<PodcastDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    showName: { type: String, required: true, trim: true, maxlength: 140 },
    episodeTitle: { type: String, required: true, trim: true, maxlength: 200 },
    episodeUrl: { type: String, default: null, maxlength: 500 },
    status: { type: String, enum: ['to_listen', 'completed'], default: 'to_listen' },
    durationMinutes: { type: Number, default: null, min: 1, max: 600 },
    takeaways: { type: String, default: null, maxlength: 2000 },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

PodcastSchema.index({ userId: 1, status: 1, createdAt: -1 });

export const BookModel = model<BookDocument>('Book', BookSchema);
export const ArticleModel = model<ArticleDocument>('Article', ArticleSchema);
export const PodcastModel = model<PodcastDocument>('Podcast', PodcastSchema);
