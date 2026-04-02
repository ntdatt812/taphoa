import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { remindersService } from '@/services/reminders.service';

export function useOverdueDebts(days = 30) {
  return useQuery({
    queryKey: ['reminders', 'overdue', days],
    queryFn: () => remindersService.getOverdue(days),
    refetchInterval: 60000,
  });
}

export function useGenerateReminders(days = 30) {
  return useQuery({
    queryKey: ['reminders', 'generate', days],
    queryFn: () => remindersService.generate(days),
    refetchInterval: 60000,
  });
}

export function useMarkReminded() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (customerId: string) => remindersService.markReminded(customerId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reminders'] });
    },
  });
}
