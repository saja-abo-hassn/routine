export type DatabaseStatusProvider = () => 'connected' | 'unavailable';

export function checkHealth(getDatabaseStatus: DatabaseStatusProvider): 'connected' | 'unavailable' {
  try {
    return getDatabaseStatus();
  } catch {
    return 'unavailable';
  }
}
