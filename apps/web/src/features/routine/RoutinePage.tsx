import { CalendarClock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PillarPageHeader } from '../../components/ui/PillarPageHeader';
import { MonthlyStreakChain } from '../streak/MonthlyStreakChain';
import { DailyRoutineSection } from './DailyRoutineSection';

export function RoutinePage() {
  const { t } = useTranslation(['common', 'routine']);

  return (
    <div className="flex flex-col gap-6">
      <PillarPageHeader
        icon={<CalendarClock className="h-5 w-5" />}
        title={t('common:navigation.routine')}
        subtitle={t('routine:daily.subtitle')}
      />

      <DailyRoutineSection />
      <MonthlyStreakChain />
    </div>
  );
}
