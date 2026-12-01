import beaconCarbonTall from './beacon-carbon-tall.png'
import beaconCarbonWide from './beacon-carbon-wide-5.png'
import beaconFieldTall from './beacon-field-tall.png'
import beaconFieldWide from './beacon-field-wide-5.png'
import cityCarbonTall from './city-carbon-tall.png'
import cityCarbonWide from './city-carbon-wide-5.png'
import cityFieldTall from './city-field-tall.png'
import cityFieldWide from './city-field-wide-5.png'
import orbitCarbonTall from './orbit-carbon-tall.png'
import orbitCarbonWide from './orbit-carbon-wide-5.png'
import orbitFieldTall from './orbit-field-tall.png'
import orbitFieldWide from './orbit-field-wide-5.png'
import ringCarbonTall from './ring-carbon-tall.png'
import ringCarbonWide from './ring-carbon-wide-5.png'
import ringFieldTall from './ring-field-tall.png'
import ringFieldWide from './ring-field-wide-5.png'
import spiresCarbonTall from './spires-carbon-tall.png'
import spiresCarbonWide from './spires-carbon-wide-5.png'
import spiresFieldTall from './spires-field-tall.png'
import spiresFieldWide from './spires-field-wide-5.png'
import stationCarbonTall from './station-carbon-tall.png'
import stationCarbonWide from './station-carbon-wide-5.png'
import stationFieldTall from './station-field-tall.png'
import stationFieldWide from './station-field-wide-5.png'
import type { ResolvedTheme } from '@/lib/theme'

export const SCENE_KINDS = ['ring', 'spires', 'orbit', 'city', 'station', 'beacon'] as const
export type SceneKind = (typeof SCENE_KINDS)[number]
export type SceneSize = 'tall' | 'wide-5'

export interface SceneSet {
  tall: string
  'wide-5': string
  /** Alias for `wide-5` for callers expecting `wide`. */
  wide: string
}

export const SCENES: Record<SceneKind, Record<ResolvedTheme, SceneSet>> = {
  ring: {
    carbon: { tall: ringCarbonTall, 'wide-5': ringCarbonWide, wide: ringCarbonWide },
    field: { tall: ringFieldTall, 'wide-5': ringFieldWide, wide: ringFieldWide },
  },
  spires: {
    carbon: { tall: spiresCarbonTall, 'wide-5': spiresCarbonWide, wide: spiresCarbonWide },
    field: { tall: spiresFieldTall, 'wide-5': spiresFieldWide, wide: spiresFieldWide },
  },
  orbit: {
    carbon: { tall: orbitCarbonTall, 'wide-5': orbitCarbonWide, wide: orbitCarbonWide },
    field: { tall: orbitFieldTall, 'wide-5': orbitFieldWide, wide: orbitFieldWide },
  },
  city: {
    carbon: { tall: cityCarbonTall, 'wide-5': cityCarbonWide, wide: cityCarbonWide },
    field: { tall: cityFieldTall, 'wide-5': cityFieldWide, wide: cityFieldWide },
  },
  station: {
    carbon: { tall: stationCarbonTall, 'wide-5': stationCarbonWide, wide: stationCarbonWide },
    field: { tall: stationFieldTall, 'wide-5': stationFieldWide, wide: stationFieldWide },
  },
  beacon: {
    carbon: { tall: beaconCarbonTall, 'wide-5': beaconCarbonWide, wide: beaconCarbonWide },
    field: { tall: beaconFieldTall, 'wide-5': beaconFieldWide, wide: beaconFieldWide },
  },
}

/** Returns the bundled scene URL for a given scene kind, resolved theme, and aspect variant. */
export function sceneUrl(
  kind: SceneKind,
  theme: ResolvedTheme,
  size: SceneSize = 'wide-5',
): string {
  return SCENES[kind][theme][size]
}
