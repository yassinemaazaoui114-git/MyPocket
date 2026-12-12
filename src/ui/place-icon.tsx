import type { LucideProps } from 'lucide-react-native';
import { ICONS } from '@/lib/places';
import type { Place } from '@/lib/store';

/** An unknown icon shows the wallet. */
export function PlaceIcon({ place, ...rest }: { place: Pick<Place, 'icon'> | undefined } & LucideProps) {
  const { icon: Icon } = ICONS[place?.icon ?? ''] ?? ICONS.wallet;
  return <Icon strokeWidth={2} {...rest} />;
}
