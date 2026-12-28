import alpine from '../../assets/alpine-light.svg';
import lake from '../../assets/image-preview-sample.svg';
import stairs from '../../assets/tidal-stairs.svg';
import dunes from '../../assets/wind-traces.svg';
import { localized } from '../../content/playground-content';

/** Keep the gallery, image preview, and floating toolbar on the same collection. */
export const artwork = [
  {
    id: 'aurora-lake',
    title: localized('Aurora lake', '极光湖畔'),
    tag: 'light',
    summary: localized('Northern lights reflected in a mountain lake.', '山间湖面映出一道极光。'),
    src: lake,
  },
  {
    id: 'tidal-stairs',
    title: localized('Tidal stairs', '潮汐阶梯'),
    tag: 'space',
    summary: localized('A sunlit stairway descends to the sea.', '阳光穿过拱门，石阶伸向海面。'),
    src: stairs,
  },
  {
    id: 'wind-traces',
    title: localized('Wind traces', '风的轨迹'),
    tag: 'motion',
    summary: localized('Wind draws parallel curves across the dunes.', '风在沙丘上留下层层曲线。'),
    src: dunes,
  },
  {
    id: 'alpine-light',
    title: localized('First light', '雪岭初光'),
    tag: 'light',
    summary: localized('Warm light reaches the ridge above the pines.', '松林上方，晨光照亮山脊。'),
    src: alpine,
  },
] as const;
