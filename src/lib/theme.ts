import { useColorScheme } from 'react-native';
import { useStore, type Place } from './store';

const light = {
  dark: false,
  bg: '#DCEFE5', surface: '#F6FEFA', soft: '#E6F4EC', track: '#D3E6DC', line: '#D5E7DD',
  ink: '#172437', muted: '#4C6370', onInk: '#F6FEFA',
  // From the app icon.
  navy: '#172437', note: '#4EF89D', pine: '#036A45', onNavy: '#F6FEFA', navyMuted: '#A9BDC4',
  action: '#0B6B4B', onAction: '#F6FEFA', bar: '#16936A',
  over: '#B8412B', overFill: '#F08E72',
};

export type Theme = { [K in keyof typeof light]: (typeof light)[K] extends boolean ? boolean : string };

const dark: Theme = {
  dark: true,
  bg: '#0D1622', surface: '#172437', soft: '#1F3046', track: '#2A3D54', line: '#24364C',
  ink: '#EAF7F0', muted: '#9DB1B8', onInk: '#0D1622',
  navy: '#172437', note: '#4EF89D', pine: '#036A45', onNavy: '#F6FEFA', navyMuted: '#A9BDC4',
  action: '#4EF89D', onAction: '#0D2A20', bar: '#3DD98A',
  over: '#F59A82', overFill: '#F08E72',
};

export function useTheme(): Theme {
  const system = useColorScheme();
  const { theme } = useStore();
  return (theme === 'system' ? system : theme) === 'dark' ? dark : light;
}

export const CORNER = 24;

const INK = '#172437';
const WHITE = '#FFFFFF';

/** Places share one family of greens and blues, so opening any of them still feels calm. */
const BLOCKS: [fill: string, ink: string][] = [
  ['#0B6B4B', WHITE], ['#2F4D68', WHITE], ['#8AD6C2', INK], ['#3F726C', WHITE], ['#9CC7DB', INK], ['#F3EFB2', INK], ['#B4EACF', INK], ['#3A5878', WHITE],
];

export function blockOf(place: Pick<Place, 'hue'> | undefined) {
  const [fill, ink] = BLOCKS[(place?.hue ?? 0) % BLOCKS.length];
  return { fill, ink };
}
