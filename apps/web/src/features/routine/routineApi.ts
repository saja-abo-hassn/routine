import type {
  CreateRoutineBlockInput,
  LinkedPillar,
  UpdateRoutineBlockInput,
  UpsertRoutineTemplateInput,
} from '@routine/shared';
import { apiClient } from '../../lib/apiClient';
import type {
  DailyRoutineDto,
  MonthlyStreakDto,
  RoutineBlockDto,
} from '../dashboard/dashboardApi';

export interface RoutineTodayResponse {
  routine: DailyRoutineDto;
  streak: MonthlyStreakDto;
}

export interface RoutineMutationResponse {
  routine: DailyRoutineDto;
  block?: RoutineBlockDto;
  streak: MonthlyStreakDto;
  pillarCreditedNow?: boolean;
  creditedPillar?: LinkedPillar | null;
}

export interface RoutineTemplateResponse {
  template: {
    id: string;
    blocks: {
      id: string;
      startTime: string;
      endTime: string;
      title: string;
      notes: string | null;
      linkedPillar: LinkedPillar;
      linkedAction: RoutineBlockDto['linkedAction'];
      linkedEntityId: string | null;
    }[];
  };
}

export const routineApi = {
  getToday: async () =>
    (await apiClient.get<RoutineTodayResponse>('/api/v1/routine/today')).data,

  addBlock: async (dateKey: string, payload: CreateRoutineBlockInput) =>
    (
      await apiClient.post<RoutineMutationResponse>(
        `/api/v1/routine/${dateKey}/blocks`,
        payload,
      )
    ).data,

  updateBlock: async (
    dateKey: string,
    blockId: string,
    payload: UpdateRoutineBlockInput,
  ) =>
    (
      await apiClient.patch<RoutineMutationResponse>(
        `/api/v1/routine/${dateKey}/blocks/${blockId}`,
        payload,
      )
    ).data,

  deleteBlock: async (dateKey: string, blockId: string) =>
    (
      await apiClient.delete<RoutineMutationResponse>(
        `/api/v1/routine/${dateKey}/blocks/${blockId}`,
      )
    ).data,

  toggleBlock: async (dateKey: string, blockId: string, isCompleted: boolean) =>
    (
      await apiClient.patch<RoutineMutationResponse>(
        `/api/v1/routine/${dateKey}/blocks/${blockId}/toggle`,
        { isCompleted },
      )
    ).data,

  getTemplate: async () =>
    (await apiClient.get<RoutineTemplateResponse>('/api/v1/routine/template')).data.template,

  upsertTemplate: async (payload: UpsertRoutineTemplateInput) =>
    (await apiClient.put<RoutineTemplateResponse>('/api/v1/routine/template', payload)).data
      .template,
};
