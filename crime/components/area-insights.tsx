import { Card } from '@/components/ui/card';
import { AlertCircle, TrendingUp, TrendingDown } from 'lucide-react';

interface AreaInsight {
  totalIncidents: number;
  riskScore: number;
  categoryBreakdown: Array<{ category: string; count: number }>;
  trend: 'increasing' | 'stable' | 'decreasing';
}

export function AreaInsights({
  data,
  title,
}: {
  data: AreaInsight | null;
  title: string;
}) {
  if (!data) {
    return (
      <Card className="border border-border bg-background p-6">
        <p className="text-muted-foreground">Loading area data...</p>
      </Card>
    );
  }

  const getRiskLevel = (score: number) => {
    if (score < 30) return { level: 'Low', color: 'text-green-500', bgColor: 'bg-green-50 dark:bg-green-900/20' };
    if (score < 65) return { level: 'Medium', color: 'text-yellow-500', bgColor: 'bg-yellow-50 dark:bg-yellow-900/20' };
    return { level: 'High', color: 'text-red-500', bgColor: 'bg-red-50 dark:bg-red-900/20' };
  };

  const risk = getRiskLevel(data.riskScore);

  return (
    <Card className="border border-border bg-background p-6 space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-3xl font-bold text-foreground">{data.totalIncidents}</p>
            <p className="text-sm text-muted-foreground">incidents reported</p>
          </div>
          <div className={`flex items-center gap-2 px-3 py-1 rounded-full ${risk.bgColor}`}>
            <AlertCircle className={`h-4 w-4 ${risk.color}`} />
            <span className={`font-semibold text-sm ${risk.color}`}>{risk.level} Risk</span>
          </div>
        </div>
      </div>

      <div className="border-t border-border pt-4">
        <h4 className="text-sm font-semibold text-foreground mb-3">Category Breakdown</h4>
        <div className="space-y-2">
          {data.categoryBreakdown.length > 0 ? (
            data.categoryBreakdown.map((cat) => (
              <div key={cat.category} className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground capitalize">
                  {cat.category.replace(/_/g, ' ')}
                </span>
                <span className="font-semibold text-foreground">{cat.count}</span>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">No incidents in this category</p>
          )}
        </div>
      </div>

      <div className="border-t border-border pt-4">
        <div className="flex items-center gap-2">
          {data.trend === 'increasing' && (
            <>
              <TrendingUp className="h-4 w-4 text-red-500" />
              <span className="text-sm font-semibold text-red-500">Incidents increasing</span>
            </>
          )}
          {data.trend === 'decreasing' && (
            <>
              <TrendingDown className="h-4 w-4 text-green-500" />
              <span className="text-sm font-semibold text-green-500">Incidents decreasing</span>
            </>
          )}
          {data.trend === 'stable' && (
            <span className="text-sm font-semibold text-foreground">Incident trend stable</span>
          )}
        </div>
      </div>

      <div className="bg-accent/5 border border-accent/20 rounded p-3">
        <p className="text-xs text-muted-foreground">
          Risk Score: <span className="font-semibold text-foreground">{data.riskScore.toFixed(1)}/100</span>
        </p>
      </div>
    </Card>
  );
}
