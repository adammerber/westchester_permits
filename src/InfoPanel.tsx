import React from 'react';
import { PermitRecord, PermitFilter } from './types';

interface Props {
  data: PermitRecord[];
  selectedYear: number | null;
  filter: PermitFilter;
}

const InfoPanel: React.FC<Props> = ({ data, selectedYear, filter }) => {
  if (!selectedYear) {
    return (
      <div className="info-panel">
        <p style={{ color: '#9ca3af', fontSize: 13 }}>Select a year to see details</p>
      </div>
    );
  }

  const current = data.find(d => d.year === selectedYear);
  const prior = data.find(d => d.year === selectedYear - 1);

  if (!current) {
    return (
      <div className="info-panel">
        <p>No data for {selectedYear}</p>
      </div>
    );
  }

  const getValue = (record: PermitRecord, field: PermitFilter): number | null => {
    if (field === 'singleFamily') return record.singleFamily;
    if (field === 'multiFamily') return record.multiFamily;
    return record.total;
  };

  const currentVal = getValue(current, filter);
  const priorVal = prior ? getValue(prior, filter) : null;

  let pctChange: string | null = null;
  if (currentVal !== null && priorVal !== null && priorVal !== 0) {
    const pct = ((currentVal - priorVal) / priorVal) * 100;
    pctChange = `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`;
  }

  return (
    <div className="info-panel">
      <h3>{selectedYear}</h3>
      {current.suppressed ? (
        <div className="suppressed-badge">Data Suppressed</div>
      ) : (
        <>
          <div className="stat-row">
            <span className="stat-label">Total Permits</span>
            <span className="stat-value">{current.total ?? '—'}</span>
          </div>
          <div className="stat-row">
            <span className="stat-label">Single-Family</span>
            <span className="stat-value">{current.singleFamily ?? '—'}</span>
          </div>
          <div className="stat-row">
            <span className="stat-label">Multi-Family</span>
            <span className="stat-value">{current.multiFamily ?? '—'}</span>
          </div>
          {pctChange && (
            <div className="stat-row">
              <span className="stat-label">vs. Prior Year</span>
              <span className={`stat-value ${pctChange.startsWith('+') ? 'positive' : 'negative'}`}>
                {pctChange}
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default InfoPanel;
