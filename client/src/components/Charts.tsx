import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  LinearScale,
  LineElement,
  PointElement,
  RadialLinearScale,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut, Radar } from 'react-chartjs-2';
import type { Result } from '../api/types';
import { cssVar, type Theme } from '../lib/theme';

ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, BarElement, CategoryScale, LinearScale, ArcElement, Tooltip);

/** Reads the palette from CSS variables, so charts follow the active theme. */
function palette() {
  return {
    text: cssVar('--ink-soft'),
    grid: cssVar('--line'),
    teal: cssVar('--teal'),
    raised: cssVar('--paper-raised'),
    subject: (slug: string) => cssVar(`--subj-${slug}`),
  };
}

// `theme` is passed so charts re-render (and re-read CSS variables) when it changes.
export function SkillRadar({ result }: { result: Result; theme: Theme }) {
  const p = palette();
  return (
    <Radar
      aria-label="Radar chart of ten skill dimensions"
      role="img"
      data={{
        labels: result.scores.map((s) => s.label),
        datasets: [
          {
            label: 'Score',
            data: result.scores.map((s) => s.score),
            backgroundColor: p.teal + '26',
            borderColor: p.teal,
            borderWidth: 2,
            pointBackgroundColor: result.scores.map((s) => p.subject(s.subject)),
            pointBorderColor: p.raised,
            pointRadius: 4,
            pointHoverRadius: 6,
          },
        ],
      }}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          r: {
            min: 0,
            max: 100,
            ticks: { display: false, stepSize: 25 },
            grid: { color: p.grid },
            angleLines: { color: p.grid },
            pointLabels: { color: p.text, font: { size: 10.5 } },
          },
        },
        plugins: { legend: { display: false } },
      }}
    />
  );
}

export function CategoryBars({ result }: { result: Result; theme: Theme }) {
  const p = palette();
  return (
    <Bar
      aria-label="Bar chart of scores across ten categories"
      role="img"
      data={{
        labels: result.scores.map((s) => s.label),
        datasets: [
          {
            label: 'Score',
            data: result.scores.map((s) => s.score),
            backgroundColor: result.scores.map((s) => p.subject(s.subject)),
            borderRadius: 4,
            maxBarThickness: 26,
          },
        ],
      }}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: 'y',
        scales: {
          x: { min: 0, max: 100, grid: { color: p.grid }, ticks: { color: p.text } },
          y: { grid: { display: false }, ticks: { color: p.text, font: { size: 11.5 } } },
        },
        plugins: { legend: { display: false } },
      }}
    />
  );
}

export const STREAM_SLICES = [
  { key: 'science', label: 'Science', subject: 'science' },
  { key: 'commerce', label: 'Commerce', subject: 'commerce' },
  { key: 'arts', label: 'Arts/Humanities', subject: 'language' },
  { key: 'vocational', label: 'Vocational', subject: 'technical' },
] as const;

export function StreamDoughnut({ result }: { result: Result; theme: Theme }) {
  const p = palette();
  return (
    <Doughnut
      aria-label="Doughnut chart of affinity across streams"
      role="img"
      data={{
        labels: STREAM_SLICES.map((s) => s.label),
        datasets: [
          {
            data: STREAM_SLICES.map((s) => result.streamAffinity[s.key]),
            backgroundColor: STREAM_SLICES.map((s) => p.subject(s.subject)),
            borderColor: p.raised,
            borderWidth: 2,
          },
        ],
      }}
      options={{ responsive: true, maintainAspectRatio: false, cutout: '62%', plugins: { legend: { display: false } } }}
    />
  );
}
