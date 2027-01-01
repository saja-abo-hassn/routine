import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ReminderChannel, TaskPriority } from '@routine/shared';
import {
  AlertCircle,
  Bell,
  Briefcase,
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { GlassCard } from '../../../components/ui/GlassCard';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { PaginationBar } from '../../../components/ui/PaginationBar';
import { PillarPageHeader } from '../../../components/ui/PillarPageHeader';
import {
  buildMonthGrid,
  formatMonthTitle,
  formatReadableDate,
  getMonthKey,
  getTodayDateKey,
  shiftMonthKey,
} from '../../../lib/date';
import { queryKeys } from '../../../lib/queryKeys';
import { useAuthStore } from '../../../stores/authStore';
import { useUiStore } from '../../../stores/uiStore';
import {
  workApi,
  type WorkAppointmentItem,
  type WorkTaskItem,
} from '../pillarsApi';
import { invalidateRoutineSync } from '../syncQueries';

const REMINDER_MINUTES = [0, 5, 10, 15, 30, 60, 1440] as const;
const REMINDER_CHANNELS: readonly ReminderChannel[] = ['in_app', 'email', 'both'];
const PAGE_SIZE = 12;
const MAX_APPOINTMENT_LOCATION_LENGTH = 1000;

function computeNextEndTime(nextStart: string, currentEnd: string): string {
  if (!nextStart || (currentEnd && nextStart < currentEnd)) {
    return currentEnd;
  }
  const [hoursStr, minutesStr] = nextStart.split(':');
  const hours = Number(hoursStr);
  const minutes = Number(minutesStr);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return currentEnd;
  }
  const totalMinutes = hours * 60 + minutes;
  if (totalMinutes >= 23 * 60 + 59) {
    return currentEnd;
  }
  const nextTotal = Math.min(23 * 60 + 59, totalMinutes + 60);
  return `${String(Math.floor(nextTotal / 60)).padStart(2, '0')}:${String(nextTotal % 60).padStart(2, '0')}`;
}

function validateAppointmentFields(
  title: string,
  dateKey: string,
  start: string,
  end: string,
  location: string,
  t: (key: string) => string,
): string | null {
  if (!title.trim()) return t('work.appointments.missingTitle');
  if (!dateKey) return t('work.appointments.missingDate');
  if (end <= start) {
    return end === '00:00'
      ? t('work.appointments.midnightTimeHint')
      : t('work.appointments.invalidTimeRange');
  }
  if (location.trim().length > MAX_APPOINTMENT_LOCATION_LENGTH) {
    return t('work.appointments.locationTooLong');
  }
  return null;
}

function extractMutationError(error: unknown, fallback: string): string {
  if (!error || typeof error !== 'object') return fallback;
  const data = (
    error as {
      response?: {
        data?: { error?: { message?: string; details?: Array<{ message?: string }> } };
      };
    }
  ).response?.data?.error;
  return data?.details?.[0]?.message ?? data?.message ?? fallback;
}

export function WorkPage() {
  const { t, i18n } = useTranslation('pillars');
  const user = useAuthStore((state) => state.user);
  const storeLang = useUiStore((state) => state.language);
  const language = i18n.language === 'ar' ? 'ar' : storeLang;
  const queryClient = useQueryClient();

  const today = getTodayDateKey(user?.timezone);
  const [selectedDate, setSelectedDate] = useState(today);
  const [visibleMonth, setVisibleMonth] = useState(getMonthKey(today));
  const [tasksPage, setTasksPage] = useState(1);
  const [apptsPage, setApptsPage] = useState(1);

  // Queries
  const calendarQuery = useQuery({
    queryKey: queryKeys.work.calendar(visibleMonth),
    queryFn: () => workApi.getCalendar(visibleMonth),
  });

  const tasksQuery = useQuery({
    queryKey: queryKeys.work.tasks(selectedDate),
    queryFn: () => workApi.listTasks(selectedDate),
  });

  const appointmentsQuery = useQuery({
    queryKey: queryKeys.work.appointments(selectedDate),
    queryFn: () => workApi.listAppointments(selectedDate),
  });

  const dueRemindersQuery = useQuery({
    queryKey: queryKeys.work.dueReminders,
    queryFn: workApi.getDueReminders,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
  });

  // Task form state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDueTime, setTaskDueTime] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('medium');

  const invalidateWork = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.work.calendar(visibleMonth) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.work.tasks(selectedDate) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.work.appointments(selectedDate) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.work.dueReminders });
    invalidateRoutineSync(queryClient);
  };

  const createTaskMutation = useMutation({
    mutationFn: () =>
      workApi.createTask({
        title: taskTitle.trim(),
        dateKey: selectedDate,
        priority: taskPriority,
        ...(taskDueTime ? { dueTime: taskDueTime } : {}),
      }),
    onSuccess: () => {
      setTaskTitle('');
      setTaskDueTime('');
      invalidateWork();
    },
  });

  const toggleTaskMutation = useMutation({
    mutationFn: ({ id, completed }: { id: string; completed: boolean }) =>
      workApi.updateTask(id, { status: completed ? 'completed' : 'pending' }),
    onSuccess: invalidateWork,
  });

  // Edit task modal state
  const [editingTask, setEditingTask] = useState<WorkTaskItem | null>(null);
  const [editTaskTitle, setEditTaskTitle] = useState('');
  const [editTaskDueTime, setEditTaskDueTime] = useState('');
  const [editTaskPriority, setEditTaskPriority] = useState<TaskPriority>('medium');

  const openEditTaskModal = (task: WorkTaskItem) => {
    setEditingTask(task);
    setEditTaskTitle(task.title);
    setEditTaskDueTime(task.dueTime ?? '');
    setEditTaskPriority(task.priority);
  };

  const updateTaskMutation = useMutation({
    mutationFn: () =>
      workApi.updateTask(editingTask!.id, {
        title: editTaskTitle.trim(),
        dueTime: editTaskDueTime || null,
        priority: editTaskPriority,
      }),
    onSuccess: () => {
      setEditingTask(null);
      invalidateWork();
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (id: string) => workApi.deleteTask(id),
    onSuccess: invalidateWork,
  });

  // Appointment form state
  const [apptTitle, setApptTitle] = useState('');
  const [apptDate, setApptDate] = useState(today);
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [locationOrLink, setLocationOrLink] = useState('');
  const [reminderMinutesBefore, setReminderMinutesBefore] =
    useState<(typeof REMINDER_MINUTES)[number]>(15);
  const [reminderChannel, setReminderChannel] = useState<ReminderChannel>('in_app');
  const [apptFormError, setApptFormError] = useState<string | null>(null);
  const [apptSuccessDate, setApptSuccessDate] = useState<string | null>(null);

  // Edit appointment modal state
  const [editingAppt, setEditingAppt] = useState<WorkAppointmentItem | null>(null);
  const [editApptTitle, setEditApptTitle] = useState('');
  const [editApptDate, setEditApptDate] = useState(today);
  const [editApptStartTime, setEditApptStartTime] = useState('10:00');
  const [editApptEndTime, setEditApptEndTime] = useState('11:00');
  const [editApptLocation, setEditApptLocation] = useState('');
  const [editApptError, setEditApptError] = useState<string | null>(null);

  useEffect(() => {
    setApptFormError(null);
  }, [apptTitle, apptDate, startTime, endTime, locationOrLink]);

  useEffect(() => {
    setEditApptError(null);
  }, [editApptTitle, editApptDate, editApptStartTime, editApptEndTime, editApptLocation]);

  const openEditApptModal = (appt: WorkAppointmentItem) => {
    setEditingAppt(appt);
    setEditApptTitle(appt.title);
    setEditApptDate(appt.dateKey);
    setEditApptStartTime(appt.startTime);
    setEditApptEndTime(appt.endTime);
    setEditApptLocation(appt.locationOrLink ?? '');
    setEditApptError(null);
  };

  const handleSelectDate = (dateKey: string) => {
    setSelectedDate(dateKey);
    setApptDate(dateKey);
    setTasksPage(1);
    setApptsPage(1);
  };

  const createApptMutation = useMutation({
    mutationFn: () =>
      workApi.createAppointment({
        title: apptTitle.trim(),
        dateKey: apptDate,
        startTime,
        endTime,
        ...(locationOrLink.trim() ? { locationOrLink: locationOrLink.trim() } : {}),
        reminderMinutesBefore,
        reminderChannel,
      }),
    onSuccess: (created) => {
      const scheduledDateKey = created?.dateKey ?? apptDate;
      const scheduledMonthKey = getMonthKey(scheduledDateKey);
      setApptTitle('');
      setLocationOrLink('');
      setApptFormError(null);
      setApptSuccessDate(scheduledDateKey);
      if (scheduledMonthKey !== visibleMonth) {
        setVisibleMonth(scheduledMonthKey);
      }
      invalidateWork();
      void queryClient.invalidateQueries({ queryKey: queryKeys.work.calendar(scheduledMonthKey) });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.work.appointments(scheduledDateKey),
      });
    },
  });

  const updateApptMutation = useMutation({
    mutationFn: () =>
      workApi.updateAppointment(editingAppt!.id, {
        title: editApptTitle.trim(),
        dateKey: editApptDate,
        startTime: editApptStartTime,
        endTime: editApptEndTime,
        locationOrLink: editApptLocation.trim() || null,
      }),
    onSuccess: (updated) => {
      const oldMonth = getMonthKey(editingAppt!.dateKey);
      const nextMonth = getMonthKey(updated?.dateKey ?? editApptDate);
      setEditingAppt(null);
      invalidateWork();
      void queryClient.invalidateQueries({ queryKey: queryKeys.work.calendar(oldMonth) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.work.calendar(nextMonth) });
      if (updated?.dateKey) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.work.appointments(updated.dateKey),
        });
      }
    },
  });

  const toggleApptMutation = useMutation({
    mutationFn: ({ id, completed }: { id: string; completed: boolean }) =>
      workApi.updateAppointment(id, { status: completed ? 'completed' : 'scheduled' }),
    onSuccess: invalidateWork,
  });

  const dismissReminderMutation = useMutation({
    mutationFn: (id: string) => workApi.updateAppointment(id, { reminderAcknowledged: true }),
    onSuccess: invalidateWork,
  });

  const deleteApptMutation = useMutation({
    mutationFn: (id: string) => workApi.deleteAppointment(id),
    onSuccess: invalidateWork,
  });

  const calendarDayMap = new Map(
    (calendarQuery.data?.days ?? []).map((day) => [day.dateKey, day]),
  );
  const gridCells = buildMonthGrid(visibleMonth);

  const handleAddTask = (event: FormEvent) => {
    event.preventDefault();
    if (!taskTitle.trim()) return;
    createTaskMutation.mutate();
  };

  const handleAddAppt = (event: FormEvent) => {
    event.preventDefault();
    setApptSuccessDate(null);
    const validationError = validateAppointmentFields(
      apptTitle,
      apptDate,
      startTime,
      endTime,
      locationOrLink,
      t,
    );
    if (validationError) {
      setApptFormError(validationError);
      return;
    }
    setApptFormError(null);
    createApptMutation.mutate();
  };

  return (
    <div className="flex flex-col gap-6">
      <PillarPageHeader
        icon={<Briefcase className="h-5 w-5" />}
        title={t('work.title')}
        subtitle={t('work.subtitle')}
      />

      {/* Due Reminders Banner */}
      {dueRemindersQuery.data && dueRemindersQuery.data.length > 0 ? (
        <GlassCard className="border-[var(--color-accent)]/30 bg-[var(--color-accent-soft)]/50 p-4 text-start">
          <div className="flex flex-col gap-2">
            {dueRemindersQuery.data.map((rem) => (
              <div key={rem.id} className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm">
                  <Bell className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
                  <span className="font-bold text-[var(--text-primary)]">{rem.title}</span>
                  <span className="text-xs text-[var(--text-muted)] tabular-nums">
                    {rem.dateKey} • {rem.startTime}–{rem.endTime}
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => dismissReminderMutation.mutate(rem.id)}
                >
                  {t('common.completed')}
                </Button>
              </div>
            ))}
          </div>
        </GlassCard>
      ) : null}

      {/* Calendar + Daily Workspace Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Interactive Calendar */}
        <GlassCard className="p-4 sm:p-5 xl:col-span-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="min-w-0 truncate text-base font-extrabold text-[var(--text-primary)]">
              {formatMonthTitle(visibleMonth, language)}
            </h2>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setVisibleMonth((prev) => shiftMonthKey(prev, -1))}
                aria-label="Previous month"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--glass-border)] bg-white text-[var(--text-primary)] cursor-pointer hover:border-[var(--color-primary)]"
              >
                <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
              </button>
              <button
                type="button"
                onClick={() => setVisibleMonth((prev) => shiftMonthKey(prev, 1))}
                aria-label="Next month"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--glass-border)] bg-white text-[var(--text-primary)] cursor-pointer hover:border-[var(--color-primary)]"
              >
                <ChevronRight className="h-4 w-4 rtl:rotate-180" />
              </button>
            </div>
          </div>

          <div className="calendar-scroll-strip overflow-x-auto pb-1">
            <div className="grid min-w-[20.75rem] grid-cols-7 gap-1 sm:min-w-0 sm:gap-1.5">
              {gridCells.map((cell, index) => {
              if (!cell.dateKey || !cell.dayNumber) {
                return <div key={`empty-${index}`} className="h-11" />;
              }
              const meta = calendarDayMap.get(cell.dateKey);
              const isSelected = cell.dateKey === selectedDate;
              const isToday = cell.dateKey === today;
              const hasTasks = (meta?.totalTasks ?? 0) > 0;
              const hasAppointments = (meta?.appointmentsCount ?? 0) > 0;

              let cellClasses =
                'border border-transparent bg-[var(--surface-subtle)] text-[var(--text-primary)] hover:border-[var(--glass-border)] hover:bg-[var(--surface-hover)]';
              if (isSelected && hasAppointments) {
                cellClasses =
                  'brand-gradient-bg text-white shadow-sm ring-2 ring-[var(--calendar-appt-dot)] ring-offset-2 ring-offset-[var(--bg-surface)]';
              } else if (isSelected) {
                cellClasses = 'brand-gradient-bg text-white shadow-sm';
              } else if (isToday && hasAppointments) {
                cellClasses =
                  'border-2 border-[var(--color-primary-vivid)] bg-[var(--calendar-appt-bg)] text-[var(--calendar-appt-text)] ring-2 ring-[var(--calendar-appt-dot)]/45';
              } else if (isToday) {
                cellClasses =
                  'border-2 border-[var(--color-primary-vivid)] bg-[var(--color-primary-soft)]/50 text-[var(--color-primary)]';
              } else if (hasAppointments) {
                cellClasses =
                  'border border-[var(--calendar-appt-border)] bg-[var(--calendar-appt-bg)] text-[var(--calendar-appt-text)] ring-1 ring-[var(--calendar-appt-dot)]/35 hover:bg-[var(--calendar-appt-bg-hover)]';
              } else if (hasTasks) {
                cellClasses =
                  'border border-[var(--color-primary)]/20 bg-[var(--color-primary-soft)]/45 text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]/70';
              }

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => handleSelectDate(cell.dateKey!)}
                  data-date-key={cell.dateKey}
                  data-has-appointments={hasAppointments ? 'true' : 'false'}
                  data-has-tasks={hasTasks ? 'true' : 'false'}
                  aria-label={t('work.daySummary', {
                    date: cell.dateKey,
                    tasks: meta?.totalTasks ?? 0,
                    appointments: meta?.appointmentsCount ?? 0,
                  })}
                  className={`relative flex h-11 flex-col items-center justify-center rounded-xl text-xs font-bold tabular-nums transition-all cursor-pointer ${cellClasses}`}
                >
                  <span>{cell.dayNumber}</span>
                  {hasTasks || hasAppointments ? (
                    <span className="mt-0.5 flex items-center gap-1" aria-hidden="true">
                      {hasTasks ? (
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isSelected ? 'bg-white' : 'bg-[var(--color-primary)]'
                          }`}
                        />
                      ) : null}
                      {hasAppointments ? (
                        <span
                          className={`inline-flex h-2 w-2 rounded-full ring-1 ${
                            isSelected
                              ? 'bg-[var(--calendar-appt-bg)] ring-white/70'
                              : 'bg-[var(--calendar-appt-dot)] ring-[var(--bg-surface)]'
                          }`}
                        />
                      ) : null}
                    </span>
                  ) : null}
                </button>
              );
            })}
            </div>
          </div>

          {/* Calendar Color Legend */}
          <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[var(--glass-border)] pt-3 text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-3 w-3 rounded border-2 border-[var(--color-primary-vivid)] bg-[var(--color-primary-soft)]"
                aria-hidden="true"
              />
              <span>{t('work.legend.today')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--color-primary)]"
                aria-hidden="true"
              />
              <span>{t('work.legend.tasks')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--calendar-appt-text)]">
              <span
                className="inline-block h-3 w-3 rounded border border-[var(--calendar-appt-border)] bg-[var(--calendar-appt-bg)]"
                aria-hidden="true"
              />
              <span
                className="inline-block h-2 w-2 rounded-full bg-[var(--calendar-appt-dot)]"
                aria-hidden="true"
              />
              <span>{t('work.legend.appointments')}</span>
            </span>
          </div>

          <p className="mt-3 text-xs font-semibold text-[var(--color-primary)] text-start">
            {t('work.selectedDate', { date: formatReadableDate(selectedDate, language) })}
          </p>
        </GlassCard>

        {/* Tasks & Appointments for Selected Date */}
        <div className="flex flex-col gap-5 xl:col-span-7">
          {/* Tasks Card */}
          <GlassCard className="p-4 sm:p-5 text-start">
            <h2 className="mb-3 text-base font-extrabold text-[var(--text-primary)]">
              {t('work.tasks.title')}
            </h2>

            <form onSubmit={handleAddTask} className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
              <input
                type="text"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder={t('work.tasks.newPlaceholder')}
                className="min-h-11 min-w-0 flex-1 rounded-xl border border-[var(--glass-border)] bg-white px-3 text-sm text-[var(--text-primary)]"
                required
              />
              <div className="flex flex-wrap gap-2">
                <input
                  type="time"
                  value={taskDueTime}
                  onChange={(e) => setTaskDueTime(e.target.value)}
                  aria-label={t('work.tasks.dueTime')}
                  className="min-h-11 flex-1 sm:flex-initial rounded-xl border border-[var(--glass-border)] bg-white px-2.5 text-sm text-[var(--text-primary)] tabular-nums"
                />
                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                  aria-label={t('work.tasks.priority')}
                  className="min-h-11 flex-1 sm:flex-initial rounded-xl border border-[var(--glass-border)] bg-white px-2.5 text-sm text-[var(--text-primary)]"
                >
                  <option value="low">{t('work.tasks.priorities.low')}</option>
                  <option value="medium">{t('work.tasks.priorities.medium')}</option>
                  <option value="high">{t('work.tasks.priorities.high')}</option>
                </select>
                <Button type="submit" aria-label={t('common.add')} isLoading={createTaskMutation.isPending}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </form>

            {!tasksQuery.data || tasksQuery.data.length === 0 ? (
              <EmptyState icon={<CalendarIcon className="h-5 w-5" />} message={t('work.tasks.empty')} />
            ) : (
              <>
                <div className="flex flex-col gap-2">
                  {tasksQuery.data
                    .slice((tasksPage - 1) * PAGE_SIZE, tasksPage * PAGE_SIZE)
                    .map((task) => {
                  const isDone = task.status === 'completed';
                  return (
                    <div
                      key={task.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--glass-border)] bg-white/80 p-3"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            toggleTaskMutation.mutate({ id: task.id, completed: !isDone })
                          }
                          aria-label={task.title}
                          aria-pressed={isDone}
                          className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border cursor-pointer ${
                            isDone
                              ? 'brand-gradient-bg border-transparent text-white'
                              : 'border-[var(--glass-border)] bg-white text-transparent'
                          }`}
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`break-words text-sm font-semibold ${
                              isDone
                                ? 'line-through text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {task.title}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2">
                            <Badge
                              tone={
                                task.priority === 'high'
                                  ? 'rose'
                                  : task.priority === 'medium'
                                    ? 'violet'
                                    : 'neutral'
                              }
                            >
                              {t(`work.tasks.priorities.${task.priority}`)}
                            </Badge>
                            {task.dueTime ? (
                              <span className="text-xs text-[var(--text-muted)] tabular-nums">
                                {task.dueTime}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditTaskModal(task)}
                          aria-label={t('work.tasks.edit')}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--color-primary-soft)] hover:text-[var(--color-primary)] bg-transparent border-0 cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteTaskMutation.mutate(task.id)}
                          aria-label={t('common.delete')}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)] bg-transparent border-0 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <PaginationBar
                page={tasksPage}
                totalItems={tasksQuery.data.length}
                pageSize={PAGE_SIZE}
                onPageChange={setTasksPage}
              />
              </>
            )}
          </GlassCard>

          {/* Appointments & Smart Reminders Card */}
          <GlassCard className="p-4 sm:p-5 text-start">
            <h2 className="mb-3 text-base font-extrabold text-[var(--text-primary)]">
              {t('work.appointments.title')}
            </h2>

            <form onSubmit={handleAddAppt} className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Input
                  label={t('work.appointments.apptTitle')}
                  value={apptTitle}
                  onChange={(e) => setApptTitle(e.target.value)}
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <Input
                  label={t('work.appointments.date')}
                  type="date"
                  value={apptDate}
                  onChange={(e) => setApptDate(e.target.value)}
                  required
                  className="tabular-nums"
                />
              </div>

              <Input
                label={t('work.appointments.startTime')}
                type="time"
                value={startTime}
                onChange={(e) => {
                  const nextStart = e.target.value;
                  setStartTime(nextStart);
                  setEndTime((prevEnd) => computeNextEndTime(nextStart, prevEnd));
                }}
                required
              />
              <Input
                label={t('work.appointments.endTime')}
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
              />

              <label className="flex flex-col gap-1 text-start">
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  {t('work.appointments.reminderLead')}
                </span>
                <select
                  value={reminderMinutesBefore}
                  onChange={(e) =>
                    setReminderMinutesBefore(
                      Number(e.target.value) as (typeof REMINDER_MINUTES)[number],
                    )
                  }
                  className="min-h-11 rounded-xl border border-[var(--glass-border)] bg-white px-3 text-sm"
                >
                  {REMINDER_MINUTES.map((mins) => (
                    <option key={mins} value={mins}>
                      {t(`work.appointments.leads.${mins}`)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 text-start">
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  {t('work.appointments.channel')}
                </span>
                <select
                  value={reminderChannel}
                  onChange={(e) => setReminderChannel(e.target.value as ReminderChannel)}
                  className="min-h-11 rounded-xl border border-[var(--glass-border)] bg-white px-3 text-sm"
                >
                  {REMINDER_CHANNELS.map((ch) => (
                    <option key={ch} value={ch}>
                      {t(`work.appointments.channels.${ch}`)}
                    </option>
                  ))}
                </select>
              </label>

              <div className="sm:col-span-2">
                <Input
                  label={t('work.appointments.location')}
                  value={locationOrLink}
                  onChange={(e) => setLocationOrLink(e.target.value)}
                />
              </div>

              {apptFormError || createApptMutation.isError ? (
                <div className="sm:col-span-2">
                  <p
                    role="alert"
                    className="m-0 flex items-start gap-2 rounded-xl border border-[var(--color-danger)]/35 bg-[var(--color-danger-soft)] p-3 text-xs font-bold leading-relaxed text-[var(--color-danger)]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {apptFormError ??
                        extractMutationError(
                          createApptMutation.error,
                          t('work.appointments.saveError'),
                        )}
                    </span>
                  </p>
                </div>
              ) : null}

              {apptSuccessDate && !apptFormError && !createApptMutation.isError ? (
                <div className="sm:col-span-2">
                  <p
                    role="status"
                    className="m-0 rounded-xl border border-[var(--color-success)]/35 bg-[var(--color-success-soft)] p-3 text-xs font-bold text-[var(--color-success)] tabular-nums"
                  >
                    {t('work.appointments.createdSuccess', {
                      date: formatReadableDate(apptSuccessDate, language),
                    })}
                  </p>
                </div>
              ) : null}

              <div className="sm:col-span-2">
                <Button type="submit" isLoading={createApptMutation.isPending} className="w-full">
                  {t('work.appointments.add')}
                </Button>
              </div>
            </form>

            {!appointmentsQuery.data || appointmentsQuery.data.length === 0 ? (
              <EmptyState
                icon={<Clock className="h-5 w-5" />}
                message={t('work.appointments.empty')}
              />
            ) : (
              <>
                <div className="flex flex-col gap-2">
                  {appointmentsQuery.data
                    .slice((apptsPage - 1) * PAGE_SIZE, apptsPage * PAGE_SIZE)
                    .map((appt) => {
                  const isDone = appt.status === 'completed';
                  return (
                    <div
                      key={appt.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--glass-border)] bg-white/80 p-3"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            toggleApptMutation.mutate({ id: appt.id, completed: !isDone })
                          }
                          aria-label={appt.title}
                          aria-pressed={isDone}
                          className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border cursor-pointer ${
                            isDone
                              ? 'brand-gradient-bg border-transparent text-white'
                              : 'border-[var(--glass-border)] bg-white text-transparent'
                          }`}
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`break-words text-sm font-bold ${
                              isDone
                                ? 'line-through text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {appt.title}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)] tabular-nums">
                            <span>
                              {appt.startTime}–{appt.endTime}
                            </span>
                            <Badge tone="violet">
                              {t(`work.appointments.leads.${appt.reminderMinutesBefore}`)}
                            </Badge>
                            {appt.locationOrLink ? (
                              <span className="break-all">{appt.locationOrLink}</span>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditApptModal(appt)}
                          aria-label={t('work.appointments.edit')}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--color-primary-soft)] hover:text-[var(--color-primary)] bg-transparent border-0 cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteApptMutation.mutate(appt.id)}
                          aria-label={t('common.delete')}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)] bg-transparent border-0 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <PaginationBar
                page={apptsPage}
                totalItems={appointmentsQuery.data.length}
                pageSize={PAGE_SIZE}
                onPageChange={setApptsPage}
              />
              </>
            )}
          </GlassCard>
        </div>
      </div>

      {/* Edit Work Task Modal */}
      <Modal
        open={Boolean(editingTask)}
        onClose={() => setEditingTask(null)}
        title={t('work.tasks.edit')}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!editTaskTitle.trim()) return;
            updateTaskMutation.mutate();
          }}
          className="flex flex-col gap-4"
        >
          <Input
            label={t('work.tasks.title')}
            value={editTaskTitle}
            onChange={(e) => setEditTaskTitle(e.target.value)}
            required
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label={t('work.tasks.dueTime')}
              type="time"
              value={editTaskDueTime}
              onChange={(e) => setEditTaskDueTime(e.target.value)}
            />
            <label className="flex flex-col gap-1 text-start">
              <span className="text-sm font-semibold text-[var(--text-primary)]">
                {t('work.tasks.priority')}
              </span>
              <select
                value={editTaskPriority}
                onChange={(e) => setEditTaskPriority(e.target.value as TaskPriority)}
                className="min-h-11 rounded-xl border border-[var(--glass-border)] bg-white px-3 text-sm"
              >
                <option value="low">{t('work.tasks.priorities.low')}</option>
                <option value="medium">{t('work.tasks.priorities.medium')}</option>
                <option value="high">{t('work.tasks.priorities.high')}</option>
              </select>
            </label>
          </div>
          <div className="flex flex-wrap-reverse justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditingTask(null)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" isLoading={updateTaskMutation.isPending}>
              {t('common.save')}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Appointment Modal */}
      <Modal
        open={Boolean(editingAppt)}
        onClose={() => setEditingAppt(null)}
        title={t('work.appointments.edit')}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const validationError = validateAppointmentFields(
              editApptTitle,
              editApptDate,
              editApptStartTime,
              editApptEndTime,
              editApptLocation,
              t,
            );
            if (validationError) {
              setEditApptError(validationError);
              return;
            }
            setEditApptError(null);
            updateApptMutation.mutate();
          }}
          className="flex flex-col gap-4"
        >
          <Input
            label={t('work.appointments.apptTitle')}
            value={editApptTitle}
            onChange={(e) => setEditApptTitle(e.target.value)}
            required
          />
          <Input
            label={t('work.appointments.date')}
            type="date"
            value={editApptDate}
            onChange={(e) => setEditApptDate(e.target.value)}
            required
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label={t('work.appointments.startTime')}
              type="time"
              value={editApptStartTime}
              onChange={(e) => {
                const nextStart = e.target.value;
                setEditApptStartTime(nextStart);
                setEditApptEndTime((prevEnd) => computeNextEndTime(nextStart, prevEnd));
              }}
              required
            />
            <Input
              label={t('work.appointments.endTime')}
              type="time"
              value={editApptEndTime}
              onChange={(e) => setEditApptEndTime(e.target.value)}
              required
            />
          </div>
          <Input
            label={t('work.appointments.location')}
            value={editApptLocation}
            onChange={(e) => setEditApptLocation(e.target.value)}
          />
          {editApptError || updateApptMutation.isError ? (
            <p
              role="alert"
              className="m-0 flex items-start gap-2 rounded-xl border border-[var(--color-danger)]/35 bg-[var(--color-danger-soft)] p-3 text-xs font-bold leading-relaxed text-[var(--color-danger)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {editApptError ??
                  extractMutationError(updateApptMutation.error, t('work.appointments.saveError'))}
              </span>
            </p>
          ) : null}
          <div className="flex flex-wrap-reverse justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditingAppt(null)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" isLoading={updateApptMutation.isPending}>
              {t('common.save')}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
