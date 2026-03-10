import React, { useEffect, useRef, useState } from 'react';

interface Props {
  minYear: number;
  maxYear: number;
  selectedYear: number;
  onChange: (year: number) => void;
}

const YearSlider: React.FC<Props> = ({ minYear, maxYear, selectedYear, onChange }) => {
  const [playing, setPlaying] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (playing) {
      intervalRef.current = setInterval(() => {
        onChange(selectedYear >= maxYear ? minYear : selectedYear + 1);
      }, 800);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [playing, selectedYear, minYear, maxYear, onChange]);

  // Stop playback when reaching the end
  useEffect(() => {
    if (playing && selectedYear >= maxYear) {
      setPlaying(false);
    }
  }, [selectedYear, maxYear, playing]);

  return (
    <div className="year-slider">
      <button
        className="play-btn"
        onClick={() => setPlaying(!playing)}
        title={playing ? 'Pause' : 'Play'}
      >
        {playing ? '⏸' : '▶'}
      </button>
      <span className="year-label">{minYear}</span>
      <input
        type="range"
        min={minYear}
        max={maxYear}
        value={selectedYear}
        onChange={e => onChange(parseInt(e.target.value))}
        className="slider"
      />
      <span className="year-label">{maxYear}</span>
      <span className="current-year">{selectedYear}</span>
    </div>
  );
};

export default YearSlider;
