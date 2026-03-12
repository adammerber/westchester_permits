import React, { useCallback, useMemo, useState } from 'react';
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceArea,
} from 'recharts';
import { PermitRecord, WestchesterRecord, PopulationEntry } from './types';

interface Props {
  townData: PermitRecord[];
  townName: string;
  westchesterData: WestchesterRecord[];
  populationByYear: Record<number, PopulationEntry>;
  homeValueByYear: Record<number, number>;
  selectedYear: number | null;
  onYearClick: (year: number) => void;
}

type SeriesKey = 'singleFamily' | 'multiFamily' | 'westchester' | 'perCapita' | 'homeValue';

interface SeriesConfig {
  key: SeriesKey;
  label: string;
  color: string;
}

const SERIES: SeriesConfig[] = [
  { key: 'singleFamily', label: 'Single-Family', color: '#3b82f6' },
  { key: 'multiFamily', label: 'Multi-Family', color: '#8b5cf6' },
  { key: 'westchester', label: 'Westchester County', color: '#f97316' },
  { key: 'perCapita', label: 'Per 1k Residents', color: '#10b981' },
  { key: 'homeValue', label: 'Median Home Value', color: '#e11d48' },
];

const Chart: React.FC<Props> = ({
  townData, townName, westchesterData, populationByYear, homeValueByYear,
  selectedYear, onYearClick,
}) => {
  const [visible, setVisible] = useState<Record<SeriesKey, boolean>>({
    singleFamily: true,
    multiFamily: true,
    westchester: true,
    perCapita: true,
    homeValue: true,
  });

  const toggle = useCallback((key: SeriesKey) => {
    setVisible(prev => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const westMap = new Map(westchesterData.map(w => [w.year, w.total]));

  const chartData = townData.map(d => {
    const westTotal = westMap.get(d.year) ?? null;
    const entry = populationByYear[d.year];
    const totalPermits = d.total ?? 0;
    let perCapitaVal: number | null = null;
    let isInterpolated = false;
    if (entry && entry.pop > 0 && d.total !== null) {
      perCapitaVal = Math.round((totalPermits / entry.pop) * 10000) / 10;
      isInterpolated = entry.interpolated;
    }

    const homeValue = homeValueByYear[d.year] ?? null;

    return {
      year: d.year,
      singleFamily: d.singleFamily ?? 0,
      multiFamily: d.multiFamily ?? 0,
      westchester: westTotal !== null ? Math.round(westTotal) : null,
      perCapita: perCapitaVal,
      perCapitaInterpolated: isInterpolated,
      homeValue,
      suppressed: d.suppressed,
    };
  });

  const perCapitaDomain = useMemo((): [number, number] => {
    const values = chartData
      .map(d => d.perCapita)
      .filter((v): v is number => v !== null);
    if (values.length === 0) return [0, 1];
    const max = Math.max(...values);
    const padded = max * 1.15;
    const ceiling = Math.ceil(padded * 2) / 2;
    return [0, Math.max(ceiling, 0.5)];
  }, [chartData]);

  const rightMargin = 5;

  const handleChartClick = useCallback((state: any) => {
    if (state?.activeLabel) {
      onYearClick(state.activeLabel as number);
    }
  }, [onYearClick]);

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
          <>
            {visible.singleFamily && (
              <div style={{ fontSize: 12, color: '#3b82f6' }}>
                Single-Family: {item.singleFamily}
              </div>
            )}
            {visible.multiFamily && (
              <div style={{ fontSize: 12, color: '#8b5cf6' }}>
                Multi-Family: {item.multiFamily}
              </div>
            )}
            {(visible.singleFamily || visible.multiFamily) && (
              <div style={{ fontSize: 12, color: '#64748b' }}>
                Total: {item.singleFamily + item.multiFamily}
              </div>
            )}
          </>
        )}
        {visible.westchester && item.westchester !== null && (
          <div style={{ fontSize: 12, color: '#f97316' }}>
            Westchester: {item.westchester}
          </div>
        )}
        {visible.perCapita && item.perCapita !== null && (
          <div style={{ fontSize: 12, color: '#10b981' }}>
            Per 1k residents: {item.perCapita}{item.perCapitaInterpolated ? ' (est.)' : ''}
          </div>
        )}
        {visible.homeValue && item.homeValue !== null && (
          <div style={{ fontSize: 12, color: '#e11d48' }}>
            Median home value: ${item.homeValue.toLocaleString()}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="chart-container">
      <div className="chart-header">
        <h3>{townName} &mdash; Annual Residential Building Permits{selectedYear ? ` (${selectedYear})` : ''}</h3>
      </div>
      <ResponsiveContainer width="100%" height="85%">
        <ComposedChart
          data={chartData}
          margin={{ top: 5, right: rightMargin, bottom: 5, left: 0 }}
          onClick={handleChartClick}
          style={{ cursor: 'pointer' }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="year"
            tick={{ fontSize: 11 }}
            tickFormatter={(v) => v % 5 === 0 ? String(v) : ''}
          />

          <YAxis
            yAxisId="left"
            tick={{ fontSize: 11 }}
            label={{ value: 'Permits', angle: -90, position: 'insideLeft', fontSize: 12, fill: '#3b82f6' }}
          />

          {visible.westchester && (
            <YAxis
              yAxisId="westchester"
              orientation="right"
              width={45}
              tick={{ fontSize: 10, fill: '#f97316' }}
              tickLine={{ stroke: '#f97316' }}
              axisLine={{ stroke: '#f97316' }}
              tickFormatter={(v: number) => v >= 1000 ? `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k` : String(v)}
            />
          )}

          {visible.perCapita && (
            <YAxis
              yAxisId="perCapita"
              orientation="right"
              domain={perCapitaDomain}
              width={35}
              tick={{ fontSize: 10, fill: '#10b981' }}
              tickLine={{ stroke: '#10b981' }}
              axisLine={{ stroke: '#10b981' }}
              tickFormatter={(v: number) => v % 1 === 0 ? String(v) : v.toFixed(1)}
            />
          )}

          {visible.homeValue && (
            <YAxis
              yAxisId="homeValue"
              orientation="right"
              width={45}
              tick={{ fontSize: 10, fill: '#e11d48' }}
              tickLine={{ stroke: '#e11d48' }}
              axisLine={{ stroke: '#e11d48' }}
              tickFormatter={(v: number) => v >= 1000000 ? `$${(v / 1000000).toFixed(1)}M` : `$${Math.round(v / 1000)}k`}
            />
          )}

          {/* Selected year highlight band */}
          {selectedYear && (
            <ReferenceArea
              x1={selectedYear - 0.4}
              x2={selectedYear + 0.4}
              yAxisId="left"
              fill="#3b82f6"
              fillOpacity={0.08}
              stroke="#3b82f6"
              strokeOpacity={0.25}
              strokeWidth={1}
            />
          )}

          <Tooltip content={<CustomTooltip />} />

          {visible.singleFamily && (
            <Bar
              dataKey="singleFamily"
              stackId="permits"
              yAxisId="left"
              fill="#3b82f6"
              radius={visible.multiFamily ? undefined : [2, 2, 0, 0]}
            />
          )}
          {visible.multiFamily && (
            <Bar
              dataKey="multiFamily"
              stackId="permits"
              yAxisId="left"
              fill="#8b5cf6"
              radius={[2, 2, 0, 0]}
            />
          )}
          {visible.westchester && (
            <Line
              type="monotone"
              dataKey="westchester"
              yAxisId="westchester"
              stroke="#f97316"
              strokeWidth={2}
              dot={false}
              connectNulls
            />
          )}
          {visible.perCapita && (
            <Line
              type="monotone"
              dataKey="perCapita"
              yAxisId="perCapita"
              stroke="#10b981"
              strokeWidth={2}
              dot={(props: any) => {
                const { cx, cy, payload } = props;
                if (cx == null || cy == null) return <circle key={`pc-${payload?.year}`} r={0} />;
                if (payload?.perCapitaInterpolated) {
                  return <circle key={`pc-${payload.year}`} cx={cx} cy={cy} r={2.5} fill="#fff" stroke="#10b981" strokeWidth={1.5} />;
                }
                return <circle key={`pc-${payload?.year}`} cx={cx} cy={cy} r={2} fill="#10b981" />;
              }}
              connectNulls
            />
          )}
          {visible.homeValue && (
            <Line
              type="monotone"
              dataKey="homeValue"
              yAxisId="homeValue"
              stroke="#e11d48"
              strokeWidth={2}
              dot={{ r: 2, fill: '#e11d48' }}
              connectNulls
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>

      <div className="chart-legend">
        {SERIES.map(s => (
          <button
            key={s.key}
            className={`legend-item ${visible[s.key] ? '' : 'hidden-series'}`}
            onClick={() => toggle(s.key)}
          >
            <span className="legend-swatch" style={{ background: s.color }} />
            <span className="legend-label">{s.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default Chart;
