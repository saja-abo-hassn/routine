import type { AppointmentStatus, ReminderChannel, TaskPriority, TaskStatus } from '@routine/shared';
import { Types } from 'mongoose';
import {
  WorkAppointmentModel,
  WorkTaskModel,
  type WorkAppointmentDocument,
  type WorkTaskDocument,
} from '../models/work.models.js';

export interface WorkTaskRecord {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  dateKey: string;
  monthKey: string;
  dueTime: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  completedAt: Date | null;
  sourceRoutineBlockId?: string | null;
  createdAt: Date;
}

export interface WorkAppointmentRecord {
  id: string;
  userId: string;
  title: string;
  dateKey: string;
  monthKey: string;
  startTime: string;
  endTime: string;
  startAt: Date;
  endAt: Date;
  remindAt: Date;
  locationOrLink: string | null;
  notes: string | null;
  reminderMinutesBefore: number;
  reminderChannel: ReminderChannel;
  reminderAcknowledged: boolean;
  status: AppointmentStatus;
}

export interface WorkRepository {
  createTask(
    userId: string,
    data: {
      title: string;
      description: string | null;
      dateKey: string;
      monthKey: string;
      dueTime: string | null;
      priority: TaskPriority;
      status?: TaskStatus;
      completedAt?: Date | null;
      sourceRoutineBlockId?: string | null;
    },
  ): Promise<WorkTaskRecord>;
  listTasks(userId: string, filter: { dateKey?: string; monthKey?: string }): Promise<WorkTaskRecord[]>;
  findTaskById(userId: string, id: string): Promise<WorkTaskRecord | null>;
  updateTask(
    userId: string,
    id: string,
    patch: Partial<{
      title: string;
      description: string | null;
      dateKey: string;
      monthKey: string;
      dueTime: string | null;
      priority: TaskPriority;
      status: TaskStatus;
      completedAt: Date | null;
    }>,
  ): Promise<WorkTaskRecord | null>;
  deleteTask(userId: string, id: string): Promise<boolean>;

  createAppointment(
    userId: string,
    data: Omit<WorkAppointmentRecord, 'id' | 'userId'>,
  ): Promise<WorkAppointmentRecord>;
  listAppointments(
    userId: string,
    filter: { dateKey?: string; monthKey?: string },
  ): Promise<WorkAppointmentRecord[]>;
  findAppointmentById(userId: string, id: string): Promise<WorkAppointmentRecord | null>;
  updateAppointment(
    userId: string,
    id: string,
    patch: Partial<Omit<WorkAppointmentRecord, 'id' | 'userId'>>,
  ): Promise<WorkAppointmentRecord | null>;
  deleteAppointment(userId: string, id: string): Promise<boolean>;
  listDueReminders(userId: string, now: Date): Promise<WorkAppointmentRecord[]>;
}

function mapTask(doc: WorkTaskDocument): WorkTaskRecord {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    title: doc.title,
    description: doc.description,
    dateKey: doc.dateKey,
    monthKey: doc.monthKey,
    dueTime: doc.dueTime,
    priority: doc.priority,
    status: doc.status,
    completedAt: doc.completedAt,
    sourceRoutineBlockId: doc.sourceRoutineBlockId ?? null,
    createdAt: doc.createdAt,
  };
}

function mapAppointment(doc: WorkAppointmentDocument): WorkAppointmentRecord {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    title: doc.title,
    dateKey: doc.dateKey,
    monthKey: doc.monthKey,
    startTime: doc.startTime,
    endTime: doc.endTime,
    startAt: doc.startAt,
    endAt: doc.endAt,
    remindAt: doc.remindAt,
    locationOrLink: doc.locationOrLink,
    notes: doc.notes,
    reminderMinutesBefore: doc.reminderMinutesBefore,
    reminderChannel: doc.reminderChannel,
    reminderAcknowledged: doc.reminderAcknowledged,
    status: doc.status,
  };
}

export class MongooseWorkRepository implements WorkRepository {
  async createTask(
    userId: string,
    data: {
      title: string;
      description: string | null;
      dateKey: string;
      monthKey: string;
      dueTime: string | null;
      priority: TaskPriority;
      status?: TaskStatus;
      completedAt?: Date | null;
      sourceRoutineBlockId?: string | null;
    },
  ): Promise<WorkTaskRecord> {
    const doc = await WorkTaskModel.create({
      userId: new Types.ObjectId(userId),
      ...data,
    });
    return mapTask(doc);
  }

  async listTasks(
    userId: string,
    filter: { dateKey?: string; monthKey?: string },
  ): Promise<WorkTaskRecord[]> {
    if (!Types.ObjectId.isValid(userId)) return [];
    const query: Record<string, unknown> = { userId: new Types.ObjectId(userId) };
    if (filter.dateKey) query.dateKey = filter.dateKey;
    if (filter.monthKey) query.monthKey = filter.monthKey;
    const docs = await WorkTaskModel.find(query).sort({ dateKey: 1, dueTime: 1, createdAt: 1 });
    return docs.map(mapTask);
  }

  async findTaskById(userId: string, id: string): Promise<WorkTaskRecord | null> {
    if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(id)) return null;
    const doc = await WorkTaskModel.findOne({
      _id: new Types.ObjectId(id),
      userId: new Types.ObjectId(userId),
    });
    return doc ? mapTask(doc) : null;
  }

  async updateTask(
    userId: string,
    id: string,
    patch: Partial<{
      title: string;
      description: string | null;
      dateKey: string;
      monthKey: string;
      dueTime: string | null;
      priority: TaskPriority;
      status: TaskStatus;
      completedAt: Date | null;
    }>,
  ): Promise<WorkTaskRecord | null> {
    if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(id)) return null;
    const doc = await WorkTaskModel.findOneAndUpdate(
      { _id: new Types.ObjectId(id), userId: new Types.ObjectId(userId) },
      { $set: patch },
      { new: true, runValidators: true },
    );
    return doc ? mapTask(doc) : null;
  }

  async deleteTask(userId: string, id: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(id)) return false;
    const res = await WorkTaskModel.deleteOne({
      _id: new Types.ObjectId(id),
      userId: new Types.ObjectId(userId),
    });
    return res.deletedCount === 1;
  }

  async createAppointment(
    userId: string,
    data: Omit<WorkAppointmentRecord, 'id' | 'userId'>,
  ): Promise<WorkAppointmentRecord> {
    const doc = await WorkAppointmentModel.create({
      userId: new Types.ObjectId(userId),
      ...data,
    });
    return mapAppointment(doc);
  }

  async listAppointments(
    userId: string,
    filter: { dateKey?: string; monthKey?: string },
  ): Promise<WorkAppointmentRecord[]> {
    if (!Types.ObjectId.isValid(userId)) return [];
    const query: Record<string, unknown> = { userId: new Types.ObjectId(userId) };
    if (filter.dateKey) query.dateKey = filter.dateKey;
    if (filter.monthKey) query.monthKey = filter.monthKey;
    const docs = await WorkAppointmentModel.find(query).sort({ startAt: 1 });
    return docs.map(mapAppointment);
  }

  async findAppointmentById(userId: string, id: string): Promise<WorkAppointmentRecord | null> {
    if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(id)) return null;
    const doc = await WorkAppointmentModel.findOne({
      _id: new Types.ObjectId(id),
      userId: new Types.ObjectId(userId),
    });
    return doc ? mapAppointment(doc) : null;
  }

  async updateAppointment(
    userId: string,
    id: string,
    patch: Partial<Omit<WorkAppointmentRecord, 'id' | 'userId'>>,
  ): Promise<WorkAppointmentRecord | null> {
    if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(id)) return null;
    const doc = await WorkAppointmentModel.findOneAndUpdate(
      { _id: new Types.ObjectId(id), userId: new Types.ObjectId(userId) },
      { $set: patch },
      { new: true, runValidators: true },
    );
    return doc ? mapAppointment(doc) : null;
  }

  async deleteAppointment(userId: string, id: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(id)) return false;
    const res = await WorkAppointmentModel.deleteOne({
      _id: new Types.ObjectId(id),
      userId: new Types.ObjectId(userId),
    });
    return res.deletedCount === 1;
  }

  async listDueReminders(userId: string, now: Date): Promise<WorkAppointmentRecord[]> {
    if (!Types.ObjectId.isValid(userId)) return [];
    const graceWindowStart = new Date(now.getTime() - 15 * 60 * 1000);
    const docs = await WorkAppointmentModel.find({
      userId: new Types.ObjectId(userId),
      status: 'scheduled',
      reminderAcknowledged: false,
      remindAt: { $lte: now },
      endAt: { $gte: graceWindowStart },
    }).sort({ startAt: 1 });
    return docs.map(mapAppointment);
  }
}
