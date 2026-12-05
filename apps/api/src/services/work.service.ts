import type {
  CreateAppointmentInput,
  CreateWorkTaskInput,
  UpdateAppointmentInput,
  UpdateWorkTaskInput,
} from '@routine/shared';
import type { UserRepository } from '../repositories/auth.repository.js';
import type { WorkRepository } from '../repositories/work.repository.js';
import { ApiError } from '../utils/api-error.js';
import { getMonthKeyFromDateKey, parseDateTimeInTimezone } from '../utils/date-key.js';

export class WorkService {
  constructor(
    private readonly workRepo: WorkRepository,
    private readonly userRepo: Pick<UserRepository, 'findById'>,
  ) {}

  private async getUserTimezone(userId: string): Promise<string> {
    const user = await this.userRepo.findById(userId);
    return user?.timezone ?? 'UTC';
  }

  async getCalendarMonth(userId: string, monthKey: string) {
    const [tasks, appointments] = await Promise.all([
      this.workRepo.listTasks(userId, { monthKey }),
      this.workRepo.listAppointments(userId, { monthKey }),
    ]);

    const dayMap = new Map<
      string,
      { dateKey: string; totalTasks: number; completedTasks: number; appointmentsCount: number }
    >();

    const ensureDay = (dateKey: string) => {
      let entry = dayMap.get(dateKey);
      if (!entry) {
        entry = { dateKey, totalTasks: 0, completedTasks: 0, appointmentsCount: 0 };
        dayMap.set(dateKey, entry);
      }
      return entry;
    };

    for (const task of tasks) {
      const day = ensureDay(task.dateKey);
      day.totalTasks += 1;
      if (task.status === 'completed') day.completedTasks += 1;
    }

    for (const appt of appointments) {
      if (appt.status === 'cancelled') continue;
      const day = ensureDay(appt.dateKey);
      day.appointmentsCount += 1;
    }

    return {
      monthKey,
      days: [...dayMap.values()].sort((a, b) => a.dateKey.localeCompare(b.dateKey)),
    };
  }

  async listTasks(userId: string, filter: { dateKey?: string; monthKey?: string }) {
    return this.workRepo.listTasks(userId, filter);
  }

  async createTask(userId: string, input: CreateWorkTaskInput) {
    return this.workRepo.createTask(userId, {
      title: input.title,
      description: input.description ?? null,
      dateKey: input.dateKey,
      monthKey: getMonthKeyFromDateKey(input.dateKey),
      dueTime: input.dueTime ?? null,
      priority: input.priority,
    });
  }

  async updateTask(userId: string, id: string, input: UpdateWorkTaskInput) {
    const existing = await this.workRepo.findTaskById(userId, id);
    if (!existing) {
      throw ApiError.notFound('Work task not found.', 'TASK_NOT_FOUND');
    }

    const patch: Parameters<WorkRepository['updateTask']>[2] = {};
    if (input.title !== undefined) patch.title = input.title;
    if (input.description !== undefined) patch.description = input.description;
    if (input.dateKey !== undefined) {
      patch.dateKey = input.dateKey;
      patch.monthKey = getMonthKeyFromDateKey(input.dateKey);
    }
    if (input.dueTime !== undefined) patch.dueTime = input.dueTime;
    if (input.priority !== undefined) patch.priority = input.priority;
    if (input.status !== undefined) {
      patch.status = input.status;
      patch.completedAt = input.status === 'completed' ? (existing.completedAt ?? new Date()) : null;
    }

    const updated = await this.workRepo.updateTask(userId, id, patch);
    if (!updated) {
      throw ApiError.notFound('Work task not found.', 'TASK_NOT_FOUND');
    }
    return updated;
  }

  async deleteTask(userId: string, id: string) {
    const deleted = await this.workRepo.deleteTask(userId, id);
    if (!deleted) {
      throw ApiError.notFound('Work task not found.', 'TASK_NOT_FOUND');
    }
  }

  async listAppointments(userId: string, filter: { dateKey?: string; monthKey?: string }) {
    return this.workRepo.listAppointments(userId, filter);
  }

  async createAppointment(userId: string, input: CreateAppointmentInput) {
    const timezone = await this.getUserTimezone(userId);
    const startAt = parseDateTimeInTimezone(input.dateKey, input.startTime, timezone);
    const endAt = parseDateTimeInTimezone(input.dateKey, input.endTime, timezone);
    const remindAt = new Date(startAt.getTime() - input.reminderMinutesBefore * 60 * 1000);

    return this.workRepo.createAppointment(userId, {
      title: input.title,
      dateKey: input.dateKey,
      monthKey: getMonthKeyFromDateKey(input.dateKey),
      startTime: input.startTime,
      endTime: input.endTime,
      startAt,
      endAt,
      remindAt,
      locationOrLink: input.locationOrLink ?? null,
      notes: input.notes ?? null,
      reminderMinutesBefore: input.reminderMinutesBefore,
      reminderChannel: input.reminderChannel,
      reminderAcknowledged: false,
      status: 'scheduled',
    });
  }

  async updateAppointment(userId: string, id: string, input: UpdateAppointmentInput) {
    const existing = await this.workRepo.findAppointmentById(userId, id);
    if (!existing) {
      throw ApiError.notFound('Appointment not found.', 'APPOINTMENT_NOT_FOUND');
    }

    const nextDateKey = input.dateKey ?? existing.dateKey;
    const nextStartTime = input.startTime ?? existing.startTime;
    const nextEndTime = input.endTime ?? existing.endTime;
    if (nextEndTime <= nextStartTime) {
      throw ApiError.badRequest('End time must be after start time.', undefined, 'INVALID_TIME_RANGE');
    }

    const nextReminderMinutes = input.reminderMinutesBefore ?? existing.reminderMinutesBefore;
    const timingChanged =
      input.dateKey !== undefined ||
      input.startTime !== undefined ||
      input.endTime !== undefined ||
      input.reminderMinutesBefore !== undefined;

    const patch: Parameters<WorkRepository['updateAppointment']>[2] = {};
    if (input.title !== undefined) patch.title = input.title;
    if (input.locationOrLink !== undefined) patch.locationOrLink = input.locationOrLink;
    if (input.notes !== undefined) patch.notes = input.notes;
    if (input.reminderChannel !== undefined) patch.reminderChannel = input.reminderChannel;
    if (input.status !== undefined) patch.status = input.status;
    if (input.reminderAcknowledged !== undefined) {
      patch.reminderAcknowledged = input.reminderAcknowledged;
    }

    if (timingChanged) {
      const timezone = await this.getUserTimezone(userId);
      const startAt = parseDateTimeInTimezone(nextDateKey, nextStartTime, timezone);
      const endAt = parseDateTimeInTimezone(nextDateKey, nextEndTime, timezone);
      patch.dateKey = nextDateKey;
      patch.monthKey = getMonthKeyFromDateKey(nextDateKey);
      patch.startTime = nextStartTime;
      patch.endTime = nextEndTime;
      patch.startAt = startAt;
      patch.endAt = endAt;
      patch.reminderMinutesBefore = nextReminderMinutes;
      patch.remindAt = new Date(startAt.getTime() - nextReminderMinutes * 60 * 1000);
      if (input.reminderAcknowledged === undefined) {
        patch.reminderAcknowledged = false;
      }
    }

    const updated = await this.workRepo.updateAppointment(userId, id, patch);
    if (!updated) {
      throw ApiError.notFound('Appointment not found.', 'APPOINTMENT_NOT_FOUND');
    }
    return updated;
  }

  async deleteAppointment(userId: string, id: string) {
    const deleted = await this.workRepo.deleteAppointment(userId, id);
    if (!deleted) {
      throw ApiError.notFound('Appointment not found.', 'APPOINTMENT_NOT_FOUND');
    }
  }

  async getDueReminders(userId: string, now = new Date()) {
    return this.workRepo.listDueReminders(userId, now);
  }
}
