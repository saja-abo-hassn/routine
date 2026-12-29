import type { ArticleStatus, BookStatus, CareCategory, PodcastStatus } from '@routine/shared';

export const queryKeys = {
  dashboard: {
    summary: (dateKey: string) => ['dashboard', 'summary', dateKey] as const,
  },
  health: {
    profile: ['pillars', 'health', 'profile'] as const,
    weights: (monthKey: string) => ['pillars', 'health', 'weights', monthKey] as const,
    meals: (dateKey: string) => ['pillars', 'health', 'meals', dateKey] as const,
    workouts: (monthKey: string, weekOf: string) =>
      ['pillars', 'health', 'workouts', monthKey, weekOf] as const,
  },
  work: {
    calendar: (monthKey: string) => ['pillars', 'work', 'calendar', monthKey] as const,
    tasks: (dateKey: string) => ['pillars', 'work', 'tasks', dateKey] as const,
    appointments: (dateKey: string) => ['pillars', 'work', 'appointments', dateKey] as const,
    dueReminders: ['pillars', 'work', 'dueReminders'] as const,
  },
  spiritual: {
    catalog: ['pillars', 'spiritual', 'adhkar', 'catalog'] as const,
    adhkar: (dateKey: string) => ['pillars', 'spiritual', 'adhkar', dateKey] as const,
    quran: (filterKey: string) => ['pillars', 'spiritual', 'quran', filterKey] as const,
    reflections: (favoriteOnly: boolean) =>
      ['pillars', 'spiritual', 'reflections', favoriteOnly] as const,
  },
  selfCare: {
    routines: (category?: CareCategory) =>
      ['pillars', 'selfCare', 'routines', category ?? 'all'] as const,
    dailyLogs: (dateKey: string) => ['pillars', 'selfCare', 'logs', dateKey] as const,
    water: (dateKey: string) => ['pillars', 'selfCare', 'water', dateKey] as const,
  },
  culture: {
    books: (status?: BookStatus) => ['pillars', 'culture', 'books', status ?? 'all'] as const,
    articles: (status?: ArticleStatus) =>
      ['pillars', 'culture', 'articles', status ?? 'all'] as const,
    podcasts: (status?: PodcastStatus) =>
      ['pillars', 'culture', 'podcasts', status ?? 'all'] as const,
  },
  routine: {
    today: ['routine', 'today'] as const,
    byDate: (dateKey: string) => ['routine', dateKey] as const,
    template: ['routine', 'template'] as const,
  },
  streaks: {
    months: ['streaks', 'months'] as const,
    month: (monthKey: string) => ['streaks', monthKey] as const,
  },
  social: {
    friends: ['social', 'friends'] as const,
    search: (q: string) => ['social', 'search', q] as const,
    shareTargets: ['social', 'shareTargets'] as const,
    sharePolicy: (friendId: string) => ['social', 'sharePolicy', friendId] as const,
    sharedDays: (friendId: string, monthKey: string) =>
      ['social', 'sharedDays', friendId, monthKey] as const,
    sharedView: (friendId: string, dateKey: string) =>
      ['social', 'sharedView', friendId, dateKey] as const,
    receivedEncouragements: ['social', 'receivedEncouragements'] as const,
    notifications: ['social', 'notifications'] as const,
  },
};
