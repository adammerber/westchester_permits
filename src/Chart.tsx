import React from 'react';
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer, Cell
} from 'recharts';
import { PermitRecord, WestchesterRecord, PermitFilter } from './types';

interface Props {
  lewisboroData: PermitRecord[];
  westchesterData: WestchesterRecord[];
  selectedYear: number | null;
  onYearClick: (year: number) => void;
  filter: PermitFilter;
}

const Chart: React.FC<Props> = ({ lewisboroData, westchesterData, selectedYear, onYearClick, filter }) => {
  const westMap = new Map(westchesterData.map(w => [w.year, w.total]));

  const chartData = lewisboroData.map(d => {
    const westTotal = westMap.get(d.year) ?? null;
    const lewVal = filter === 'singleFamily' ? d.singleFamily
      : filter === 'multiFamily' ? d.multiFamily
      : d.total;

    return {
      year: d.year,
      lewisboro: lewVal ?? 0,
      westchester: westTotal !== null ? Math.round(westTotal) : null,
      suppressed: d.suppressed,
    };
  });

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload) return null;
    const item = payload[0]?.payload;
    if (!item) return null;

    return (
      <div className="chart-tooltip">
        <strong>{item.year}</strong>
        {item.suppressed ? (
          <div style={{ color: '#ef4444', fontSize: 12 }}>Data suppressed</div>
        ) : (
          <div style={{ fontSize: 12 }}>Lewisboro: {item.lewisboro ?? 'N/A'} permits</div>
        )}
        {item.westchester !== null && (
          <div style={{ fontSize: 12, color: '#f97316' }}>
            Westchester: {item.westchester} permits
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="chart-container">
      <h3 style={{ margin: '0 0 8px 16px', fontSize: 14, color: '#6b7280' }}>
        Annual Residential Building Permits
        {filter !== 'total' && ` (${filter === 'singleFamily' ? 'Single-Family' : 'Multi-Family'})`}
      </h3>
      <ResponsiveContainer width="100%" height="90%">
        <ComposedChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="year"
            tick={{ fontSize: 11 }}
            tickFormatter={(v) => v % 5 === 0 ? String(v) : ''}
          />
          <YAxis
            yAxisId="left"
            tick={{ fontSize: 11 }}
            label={{ value: 'Lewisboro', angle: -90, position: 'insideLeft', fontSize: 12, fill: '#3b82f6' }}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            tick={{ fontSize: 11 }}
            label={{ value: 'Westchester', angle: 90, position: 'insideRight', fontSize: 12, fill: '#f97316' }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            formatter={(value: string) => {
              if (value === 'lewisboro') return 'Lewisboro';
              if (value === 'westchester') return 'Westchester County';
              return value;
            }}
          />
          <Bar dataKey="lewisboro" name="lewisboro" yAxisId="left" radius={[2, 2, 0, 0]}>
            {chartData.map((entry, index) => (
              <Cell
                key={index}
                fill={entry.suppressed ? '#fbbf24' : '#3b82f6'}
                stroke="none"
                strokeWidth={0}
              />
            ))}
          </Bar>
          <Line
            type="monotone"
            dataKey="westchester"
            name="westchester"
            yAxisId="right"
            stroke="#f97316"
            strokeWidth={2}
            dot={false}
            connectNulls
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
};

export default Chart;
