import { CheckCircle2, Clock, ListTodo } from 'lucide-react';

interface StatsGridProps {
  total: number;
  completed: number;
  pending: number;
}

export function StatsGrid({ total, completed, pending }: StatsGridProps) {
  const completionRate = total === 0 ? 0 : Math.round((completed / total) * 100);

  const stats = [
    {
      label: 'Total Tasks',
      value: total,
      description: total === 1 ? '1 task tracked' : `${total} tasks tracked`,
      icon: ListTodo,
      iconColor: 'text-[#A78BFA]',
      iconBg: 'bg-[#8B5CF6]/12',
    },
    {
      label: 'Completed Tasks',
      value: completed,
      description: `${completionRate}% of list finished`,
      icon: CheckCircle2,
      iconColor: 'text-[#22C55E]',
      iconBg: 'bg-[#22C55E]/10',
    },
    {
      label: 'Pending Tasks',
      value: pending,
      description: pending === 0 ? 'All caught up' : `${pending} left to complete`,
      icon: Clock,
      iconColor: 'text-[#F59E0B]',
      iconBg: 'bg-[#F59E0B]/10',
    },
  ];

  return (
    <section
      aria-label="Task statistics"
      className="grid grid-cols-1 sm:grid-cols-3 gap-4"
    >
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <div
            key={stat.label}
            className="rounded-xl border border-[#252B38] bg-[#151923] px-5 py-4 transition-colors duration-150 hover:border-[#333B4D]"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-[13px] font-medium text-[#94A3B8]">{stat.label}</p>
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-lg ${stat.iconBg} ${stat.iconColor} shrink-0`}
                aria-hidden="true"
              >
                <Icon className="h-4 w-4" />
              </span>
            </div>

            <p className="mt-3 font-display text-[28px] font-semibold leading-none tracking-[-0.03em] text-[#F8FAFC] tabular-nums">
              {stat.value}
            </p>
            <p className="mt-2 text-xs text-[#94A3B8] tabular-nums">
              {stat.description}
            </p>
          </div>
        );
      })}
    </section>
  );
}
