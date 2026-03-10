import React, { useCallback, useEffect, useState } from 'react';
import LeafletMap from './Map';
import Chart from './Chart';


import { fetchLewisboroPermits, fetchWestchesterPermits } from './api';
import { PermitRecord, WestchesterRecord, PermitFilter } from './types';

const App: React.FC = () => {
  const [lewisboroData, setLewisboroData] = useState<PermitRecord[]>([]);
  const [westchesterData, setWestchesterData] = useState<WestchesterRecord[]>([]);
  const [selectedYear, setSelectedYear] = useState<number>(2023);
  const [filter, setFilter] = useState<PermitFilter>('total');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchLewisboroPermits(), fetchWestchesterPermits()])
      .then(([lew, west]) => {
        setLewisboroData(lew);
        setWestchesterData(west);
        // Set selected year to most recent with data
        const withData = lew.filter(d => d.total !== null);
        if (withData.length > 0) {
          setSelectedYear(withData[withData.length - 1].year);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleYearChange = useCallback((year: number) => {
    setSelectedYear(year);
  }, []);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
        <p>Loading permit data...</p>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Lewisboro, NY — Residential Building Permits</h1>
        <div className="filter-group">
          {(['total', 'singleFamily', 'multiFamily'] as PermitFilter[]).map(f => (
            <button
              key={f}
              className={`filter-btn ${filter === f ? 'active' : ''}`}
              onClick={() => setFilter(f)}
            >
              {f === 'total' ? 'All' : f === 'singleFamily' ? 'Single-Family' : 'Multi-Family'}
            </button>
          ))}
        </div>
      </header>

      <div className="main-content">
        <div className="left-panel">
          <LeafletMap
            selectedYear={selectedYear}
            lewisboroData={lewisboroData}
            filter={filter}
          />

        </div>
        <div className="right-panel">
          <Chart
            lewisboroData={lewisboroData}
            westchesterData={westchesterData}
            selectedYear={selectedYear}
            onYearClick={handleYearChange}
            filter={filter}
          />
        </div>
      </div>

    </div>
  );
};

export default App;
