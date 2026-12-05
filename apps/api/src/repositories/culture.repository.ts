import type { ArticleStatus, BookStatus, PodcastStatus } from '@routine/shared';
import { Types } from 'mongoose';
import {
  ArticleModel,
  BookModel,
  PodcastModel,
  type ArticleDocument,
  type BookDocument,
  type PodcastDocument,
} from '../models/culture.models.js';

export interface BookTakeawayRecord {
  id: string;
  content: string;
  pageNumber: number | null;
  createdAt: Date;
}

export interface BookRecord {
  id: string;
  userId: string;
  title: string;
  author: string;
  status: BookStatus;
  totalPages: number;
  currentPage: number;
  category: string | null;
  takeaways: BookTakeawayRecord[];
  startedAt: Date | null;
  finishedAt: Date | null;
  updatedAt: Date;
}

export interface ArticleRecord {
  id: string;
  userId: string;
  title: string;
  url: string | null;
  source: string | null;
  status: ArticleStatus;
  notes: string | null;
  completedAt: Date | null;
  createdAt: Date;
}

export interface PodcastRecord {
  id: string;
  userId: string;
  showName: string;
  episodeTitle: string;
  episodeUrl: string | null;
  status: PodcastStatus;
  durationMinutes: number | null;
  takeaways: string | null;
  completedAt: Date | null;
  createdAt: Date;
}

export interface CultureRepository {
  createBook(
    userId: string,
    data: Omit<BookRecord, 'id' | 'userId' | 'takeaways' | 'updatedAt'>,
  ): Promise<BookRecord>;
  listBooks(userId: string, status?: BookStatus): Promise<BookRecord[]>;
  findBookById(userId: string, id: string): Promise<BookRecord | null>;
  updateBook(
    userId: string,
    id: string,
    patch: Partial<Omit<BookRecord, 'id' | 'userId' | 'updatedAt'>>,
  ): Promise<BookRecord | null>;
  deleteBook(userId: string, id: string): Promise<boolean>;

  createArticle(
    userId: string,
    data: Omit<ArticleRecord, 'id' | 'userId' | 'createdAt'>,
  ): Promise<ArticleRecord>;
  listArticles(userId: string, status?: ArticleStatus): Promise<ArticleRecord[]>;
  findArticleById(userId: string, id: string): Promise<ArticleRecord | null>;
  updateArticle(
    userId: string,
    id: string,
    patch: Partial<Omit<ArticleRecord, 'id' | 'userId' | 'createdAt'>>,
  ): Promise<ArticleRecord | null>;
  deleteArticle(userId: string, id: string): Promise<boolean>;

  createPodcast(
    userId: string,
    data: Omit<PodcastRecord, 'id' | 'userId' | 'createdAt'>,
  ): Promise<PodcastRecord>;
  listPodcasts(userId: string, status?: PodcastStatus): Promise<PodcastRecord[]>;
  findPodcastById(userId: string, id: string): Promise<PodcastRecord | null>;
  updatePodcast(
    userId: string,
    id: string,
    patch: Partial<Omit<PodcastRecord, 'id' | 'userId' | 'createdAt'>>,
  ): Promise<PodcastRecord | null>;
  deletePodcast(userId: string, id: string): Promise<boolean>;
}

function mapBook(doc: BookDocument): BookRecord {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    title: doc.title,
    author: doc.author,
    status: doc.status,
    totalPages: doc.totalPages,
    currentPage: doc.currentPage,
    category: doc.category,
    takeaways: doc.takeaways.map((t) => ({
      id: t.id,
      content: t.content,
      pageNumber: t.pageNumber,
      createdAt: t.createdAt,
    })),
    startedAt: doc.startedAt,
    finishedAt: doc.finishedAt,
    updatedAt: doc.updatedAt,
  };
}

function mapArticle(doc: ArticleDocument): ArticleRecord {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    title: doc.title,
    url: doc.url,
    source: doc.source,
    status: doc.status,
    notes: doc.notes,
    completedAt: doc.completedAt,
    createdAt: doc.createdAt,
  };
}

function mapPodcast(doc: PodcastDocument): PodcastRecord {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    showName: doc.showName,
    episodeTitle: doc.episodeTitle,
    episodeUrl: doc.episodeUrl,
    status: doc.status,
    durationMinutes: doc.durationMinutes,
    takeaways: doc.takeaways,
    completedAt: doc.completedAt,
    createdAt: doc.createdAt,
  };
}

export class MongooseCultureRepository implements CultureRepository {
  async createBook(
    userId: string,
    data: Omit<BookRecord, 'id' | 'userId' | 'takeaways' | 'updatedAt'>,
  ): Promise<BookRecord> {
    const doc = await BookModel.create({
      userId: new Types.ObjectId(userId),
      ...data,
    });
    return mapBook(doc);
  }

  async listBooks(userId: string, status?: BookStatus): Promise<BookRecord[]> {
    if (!Types.ObjectId.isValid(userId)) return [];
    const query: Record<string, unknown> = { userId: new Types.ObjectId(userId) };
    if (status) query.status = status;
    const docs = await BookModel.find(query).sort({ updatedAt: -1 });
    return docs.map(mapBook);
  }

  async findBookById(userId: string, id: string): Promise<BookRecord | null> {
    if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(id)) return null;
    const doc = await BookModel.findOne({
      _id: new Types.ObjectId(id),
      userId: new Types.ObjectId(userId),
    });
    return doc ? mapBook(doc) : null;
  }

  async updateBook(
    userId: string,
    id: string,
    patch: Partial<Omit<BookRecord, 'id' | 'userId' | 'updatedAt'>>,
  ): Promise<BookRecord | null> {
    if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(id)) return null;
    const doc = await BookModel.findOneAndUpdate(
      { _id: new Types.ObjectId(id), userId: new Types.ObjectId(userId) },
      { $set: patch },
      { new: true, runValidators: true },
    );
    return doc ? mapBook(doc) : null;
  }

  async deleteBook(userId: string, id: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(id)) return false;
    const res = await BookModel.deleteOne({
      _id: new Types.ObjectId(id),
      userId: new Types.ObjectId(userId),
    });
    return res.deletedCount === 1;
  }

  async createArticle(
    userId: string,
    data: Omit<ArticleRecord, 'id' | 'userId' | 'createdAt'>,
  ): Promise<ArticleRecord> {
    const doc = await ArticleModel.create({
      userId: new Types.ObjectId(userId),
      ...data,
    });
    return mapArticle(doc);
  }

  async listArticles(userId: string, status?: ArticleStatus): Promise<ArticleRecord[]> {
    if (!Types.ObjectId.isValid(userId)) return [];
    const query: Record<string, unknown> = { userId: new Types.ObjectId(userId) };
    if (status) query.status = status;
    const docs = await ArticleModel.find(query).sort({ createdAt: -1 });
    return docs.map(mapArticle);
  }

  async findArticleById(userId: string, id: string): Promise<ArticleRecord | null> {
    if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(id)) return null;
    const doc = await ArticleModel.findOne({
      _id: new Types.ObjectId(id),
      userId: new Types.ObjectId(userId),
    });
    return doc ? mapArticle(doc) : null;
  }

  async updateArticle(
    userId: string,
    id: string,
    patch: Partial<Omit<ArticleRecord, 'id' | 'userId' | 'createdAt'>>,
  ): Promise<ArticleRecord | null> {
    if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(id)) return null;
    const doc = await ArticleModel.findOneAndUpdate(
      { _id: new Types.ObjectId(id), userId: new Types.ObjectId(userId) },
      { $set: patch },
      { new: true, runValidators: true },
    );
    return doc ? mapArticle(doc) : null;
  }

  async deleteArticle(userId: string, id: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(id)) return false;
    const res = await ArticleModel.deleteOne({
      _id: new Types.ObjectId(id),
      userId: new Types.ObjectId(userId),
    });
    return res.deletedCount === 1;
  }

  async createPodcast(
    userId: string,
    data: Omit<PodcastRecord, 'id' | 'userId' | 'createdAt'>,
  ): Promise<PodcastRecord> {
    const doc = await PodcastModel.create({
      userId: new Types.ObjectId(userId),
      ...data,
    });
    return mapPodcast(doc);
  }

  async listPodcasts(userId: string, status?: PodcastStatus): Promise<PodcastRecord[]> {
    if (!Types.ObjectId.isValid(userId)) return [];
    const query: Record<string, unknown> = { userId: new Types.ObjectId(userId) };
    if (status) query.status = status;
    const docs = await PodcastModel.find(query).sort({ createdAt: -1 });
    return docs.map(mapPodcast);
  }

  async findPodcastById(userId: string, id: string): Promise<PodcastRecord | null> {
    if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(id)) return null;
    const doc = await PodcastModel.findOne({
      _id: new Types.ObjectId(id),
      userId: new Types.ObjectId(userId),
    });
    return doc ? mapPodcast(doc) : null;
  }

  async updatePodcast(
    userId: string,
    id: string,
    patch: Partial<Omit<PodcastRecord, 'id' | 'userId' | 'createdAt'>>,
  ): Promise<PodcastRecord | null> {
    if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(id)) return null;
    const doc = await PodcastModel.findOneAndUpdate(
      { _id: new Types.ObjectId(id), userId: new Types.ObjectId(userId) },
      { $set: patch },
      { new: true, runValidators: true },
    );
    return doc ? mapPodcast(doc) : null;
  }

  async deletePodcast(userId: string, id: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(id)) return false;
    const res = await PodcastModel.deleteOne({
      _id: new Types.ObjectId(id),
      userId: new Types.ObjectId(userId),
    });
    return res.deletedCount === 1;
  }
}
