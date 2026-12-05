import type {
  CreateAppointmentInput,
  CreateWorkTaskInput,
  UpdateAppointmentInput,
  UpdateWorkTaskInput,
} from '@routine/shared';
import type { RequestHandler } from 'express';
import type { WorkService } from '../services/work.service.js';
import {
  getValidatedParams,
  getValidatedQuery,
  requireAuthUserId,
} from '../utils/auth-context.js';
import { getTodayDateKey } from '../utils/date-key.js';

export interface WorkPillarController {
  getCalendar: RequestHandler;
  listTasks: RequestHandler;
  createTask: RequestHandler;
  updateTask: RequestHandler;
  deleteTask: RequestHandler;
  listAppointments: RequestHandler;
  createAppointment: RequestHandler;
  updateAppointment: RequestHandler;
  deleteAppointment: RequestHandler;
  getDueReminders: RequestHandler;
}

export function createWorkPillarController(workService: WorkService): WorkPillarController {
  return {
    getCalendar: async (request, response, next) => {
      try {
        const query = getValidatedQuery<{ month?: string }>(request);
        const monthKey = query.month ?? getTodayDateKey().slice(0, 7);
        const calendar = await workService.getCalendarMonth(requireAuthUserId(request), monthKey);
        response.status(200).json(calendar);
      } catch (error) {
        next(error);
      }
    },

    listTasks: async (request, response, next) => {
      try {
        const query = getValidatedQuery<{ date?: string; month?: string }>(request);
        const filter: { dateKey?: string; monthKey?: string } = {};
        if (query.date) filter.dateKey = query.date;
        if (query.month) filter.monthKey = query.month;
        const tasks = await workService.listTasks(requireAuthUserId(request), filter);
        response.status(200).json({ tasks });
      } catch (error) {
        next(error);
      }
    },

    createTask: async (request, response, next) => {
      try {
        const task = await workService.createTask(
          requireAuthUserId(request),
          request.body as CreateWorkTaskInput,
        );
        response.status(201).json({ task });
      } catch (error) {
        next(error);
      }
    },

    updateTask: async (request, response, next) => {
      try {
        const { id } = getValidatedParams<{ id: string }>(request);
        const task = await workService.updateTask(
          requireAuthUserId(request),
          id,
          request.body as UpdateWorkTaskInput,
        );
        response.status(200).json({ task });
      } catch (error) {
        next(error);
      }
    },

    deleteTask: async (request, response, next) => {
      try {
        const { id } = getValidatedParams<{ id: string }>(request);
        await workService.deleteTask(requireAuthUserId(request), id);
        response.status(200).json({ message: 'Task deleted.' });
      } catch (error) {
        next(error);
      }
    },

    listAppointments: async (request, response, next) => {
      try {
        const query = getValidatedQuery<{ date?: string; month?: string }>(request);
        const filter: { dateKey?: string; monthKey?: string } = {};
        if (query.date) filter.dateKey = query.date;
        if (query.month) filter.monthKey = query.month;
        const appointments = await workService.listAppointments(
          requireAuthUserId(request),
          filter,
        );
        response.status(200).json({ appointments });
      } catch (error) {
        next(error);
      }
    },

    createAppointment: async (request, response, next) => {
      try {
        const appointment = await workService.createAppointment(
          requireAuthUserId(request),
          request.body as CreateAppointmentInput,
        );
        response.status(201).json({ appointment });
      } catch (error) {
        next(error);
      }
    },

    updateAppointment: async (request, response, next) => {
      try {
        const { id } = getValidatedParams<{ id: string }>(request);
        const appointment = await workService.updateAppointment(
          requireAuthUserId(request),
          id,
          request.body as UpdateAppointmentInput,
        );
        response.status(200).json({ appointment });
      } catch (error) {
        next(error);
      }
    },

    deleteAppointment: async (request, response, next) => {
      try {
        const { id } = getValidatedParams<{ id: string }>(request);
        await workService.deleteAppointment(requireAuthUserId(request), id);
        response.status(200).json({ message: 'Appointment deleted.' });
      } catch (error) {
        next(error);
      }
    },

    getDueReminders: async (request, response, next) => {
      try {
        const reminders = await workService.getDueReminders(requireAuthUserId(request));
        response.status(200).json({ reminders });
      } catch (error) {
        next(error);
      }
    },
  };
}
