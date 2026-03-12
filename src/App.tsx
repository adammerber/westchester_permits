import React, { useCallback, useEffect, useState } from 'react';
import LeafletMap from './Map';
import Chart from './Chart';
import SearchBox from './SearchBox';

import { fetchAllTownPermits, fetchWestchesterPermits, fetchPopulation, fetchHomeValues } from './api';
import { WestchesterRecord, TownPermitData, PopulationData, HomeValueData } from './types';

const App: React.FC = () => {
  const [townData, setTownData] = useState<TownPermitData>({});
  const [westchesterData, setWestchesterData] = useState<WestchesterRecord[]>([]);
  const [populationData, setPopulationData] = useState<PopulationData>({});
  const [homeValueData, setHomeValueData] = useState<HomeValueData>({});
  const [selectedYear, setSelectedYear] = useState<number>(2023);
  const [selectedTown, setSelectedTown] = useState<string>('Lewisboro');
  const [flyTrigger, setFlyTrigger] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchAllTownPermits(), fetchWestchesterPermits(), fetchPopulation(), fetchHomeValues()])
      .then(([towns, west, pop, homeVals]) => {
        setTownData(towns);
        setWestchesterData(west);
        setPopulationData(pop);
        setHomeValueData(homeVals);
        const lewData = towns['Lewisboro'] || [];
        const withData = lewData.filter(d => d.total !== null);
        if (withData.length > 0) {
          setSelectedYear(withData[withData.length - 1].year);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleYearChange = useCallback((year: number) => {
    setSelectedYear(year);
  }, []);

  const handleTownSelect = useCallback((town: string) => {
    setSelectedTown(town);
  }, []);

  const [searchNote, setSearchNote] = useState<string | null>(null);

  const handleSearchSelect = useCallback((town: string, note?: string) => {
    setSelectedTown(town);
    setFlyTrigger(t => t + 1);
    setSearchNote(note ?? null);
    if (note) {
      setTimeout(() => setSearchNote(null), 4000);
    }
  }, []);

  const currentTownData = townData[selectedTown] || [];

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
        <h1>{selectedTown}, NY &mdash; Residential Building Permits</h1>
        <div className="header-right">
          {searchNote && <span className="search-note">{searchNote}</span>}
          <SearchBox onSelect={handleSearchSelect} />
        </div>
      </header>

      <div className="main-content">
        <div className="left-panel">
          <LeafletMap
            selectedYear={selectedYear}
            townData={townData}
            populationData={populationData}
            selectedTown={selectedTown}
            onTownSelect={handleTownSelect}
            flyTrigger={flyTrigger}
          />
        </div>
        <div className="right-panel">
          <Chart
            townData={currentTownData}
            townName={selectedTown}
            westchesterData={westchesterData}
            populationByYear={populationData[selectedTown] || {}}
            homeValueByYear={homeValueData[selectedTown] || {}}
            selectedYear={selectedYear}
            onYearClick={handleYearChange}
          />
        </div>
      </div>
    </div>
  );
};

export default App;
