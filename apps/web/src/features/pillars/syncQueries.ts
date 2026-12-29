import type { QueryClient } from '@tanstack/react-query';

/**
 * Invalidates Daily Routine, Dashboard summary, Monthly Streak, and optionally Pillar queries
 * so edits/deletions/toggles propagate immediately between Pillars and Daily Routine.
 */
export function invalidateRoutineSync(
  queryClient: QueryClient,
  options: { includePillars?: boolean } = {},
) {
  void queryClient.invalidateQueries({ queryKey: ['routine'] });
  void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  void queryClient.invalidateQueries({ queryKey: ['streaks'] });
  if (options.includePillars) {
    void queryClient.invalidateQueries({ queryKey: ['pillars'] });
  }
}
