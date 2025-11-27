import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

interface ComparisonData {
  current: number;
  previous: number;
  change: number;
  percentageChange: number;
}

interface ComparisonMetricProps {
  data: ComparisonData;
  label: string;
  format?: "number" | "currency" | "percentage" | "hours";
  metricType?: "higher-is-better" | "lower-is-better";
  className?: string;
}

export function ComparisonMetric({
  data,
  label,
  format = "number",
  metricType = "higher-is-better",
  className,
}: ComparisonMetricProps) {
  const formatValue = (value: number): string => {
    switch (format) {
      case "currency":
        return `$${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      case "percentage":
        return `${value.toFixed(1)}%`;
      case "hours":
        return `${value.toFixed(1)}h`;
      default:
        return value.toLocaleString(undefined, { maximumFractionDigits: 1 });
    }
  };

  const getTrendColor = (): string => {
    if (Math.abs(data.percentageChange) < 0.1) return "text-gray-500";
    
    const isPositive = data.percentageChange > 0;
    const isGood = metricType === "higher-is-better" ? isPositive : !isPositive;
    
    return isGood ? "text-green-600" : "text-red-600";
  };

  const getTrendIcon = () => {
    if (Math.abs(data.percentageChange) < 0.1) {
      return <Minus className="h-4 w-4" />;
    }
    return data.percentageChange > 0 
      ? <ArrowUp className="h-4 w-4" /> 
      : <ArrowDown className="h-4 w-4" />;
  };

  const trendColor = getTrendColor();

  return (
    <div className={cn("space-y-1", className)}>
      <div className="flex items-baseline justify-between">
        <span className="text-sm text-gray-600">{label}</span>
        <div className={cn("flex items-center gap-1 text-sm font-medium", trendColor)}>
          {getTrendIcon()}
          <span>{Math.abs(data.percentageChange).toFixed(1)}%</span>
        </div>
      </div>
      <div className="flex items-baseline justify-between">
        <span className="text-2xl font-bold">{formatValue(data.current)}</span>
        <span className="text-sm text-gray-500">
          vs {formatValue(data.previous)}
        </span>
      </div>
      <div className={cn("text-xs", trendColor)}>
        {data.change >= 0 ? "+" : ""}
        {formatValue(Math.abs(data.change))} from previous period
      </div>
    </div>
  );
}
