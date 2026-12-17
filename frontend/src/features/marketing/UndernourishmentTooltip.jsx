import { REGION_DETAILS } from "./know-why-data";

/**
 * Recharts tooltip showing a region's source data and per-age-group values.
 *
 * @param {{
 *   active?: boolean,
 *   payload?: {name: string, value: number | string, color: string}[],
 *   label?: string,
 * }} props
 */
function UndernourishmentTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  const regionInfo = REGION_DETAILS[label];

  return (
    <div className="bg-white p-2 rounded-lg shadow-lg border">
      <p className="font-medium text-lg mb-2">{label}</p>
      <div className="mb-3 space-y-1">
        <p className="text-sm text-gray-600">Source: {regionInfo.source}</p>
        <p className="text-sm text-gray-600">Year: {regionInfo.year}</p>
        <p className="text-sm text-gray-600">
          Total Undernourished: {regionInfo.totalUndernourished}
        </p>
        <p className="text-sm text-gray-600">
          Overall Percentage: {regionInfo.percentage}
        </p>
      </div>
      <div className="border-t pt-2 space-y-1">
        {payload.map((entry) => (
          <p
            key={entry.name}
            style={{ color: entry.color }}
            className="text-sm"
          >
            {entry.name}: {entry.value}%
          </p>
        ))}
      </div>
    </div>
  );
}

export default UndernourishmentTooltip;
