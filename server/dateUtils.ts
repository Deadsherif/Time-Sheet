/**
 * Calculate the previous period date range based on the current period
 * Returns a date range of equal length to the input period
 */
export function calculatePreviousPeriod(startDate: Date, endDate: Date): { startDate: Date; endDate: Date } {
  const periodLength = endDate.getTime() - startDate.getTime();
  
  const previousEndDate = new Date(startDate.getTime() - 1); // Day before current start
  const previousStartDate = new Date(previousEndDate.getTime() - periodLength);
  
  return {
    startDate: previousStartDate,
    endDate: previousEndDate,
  };
}

/**
 * Calculate percentage change between two values
 */
export function calculatePercentageChange(current: number, previous: number): number {
  if (previous === 0) {
    return current > 0 ? 100 : 0;
  }
  return ((current - previous) / previous) * 100;
}

/**
 * Determine trend direction based on percentage change
 * For metrics where higher is better (revenue, billable hours, utilization)
 */
export function getTrendDirection(percentageChange: number): 'up' | 'down' | 'neutral' {
  if (Math.abs(percentageChange) < 0.1) return 'neutral';
  return percentageChange > 0 ? 'up' : 'down';
}

/**
 * Determine if trend is positive based on metric type
 * Some metrics are better when they go down (waste time, cost overruns)
 */
export function isTrendPositive(
  percentageChange: number,
  metricType: 'higher-is-better' | 'lower-is-better'
): boolean {
  if (Math.abs(percentageChange) < 0.1) return true; // Neutral is okay
  
  if (metricType === 'higher-is-better') {
    return percentageChange > 0;
  } else {
    return percentageChange < 0;
  }
}
