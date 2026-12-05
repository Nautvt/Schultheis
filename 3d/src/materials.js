/* Eén set materialen voor alle modellen, zodat ze naast elkaar als één familie ogen. */
import { MeshPhysicalMaterial, MeshStandardMaterial, DoubleSide } from 'three';

const cache = new Map();
const once = (key, make) => {
  if (!cache.has(key)) {
    const m = make();
    m.name = key;
    cache.set(key, m);
  }
  return cache.get(key);
};

export const COLORS = {
  ink: 0x151515,
  moss: 0x46512f,        // de moswand in de salon
  loveliPink: 0xeebbb6,  // het hartje van Loveli
  grey: 0x8f9697,        // 'COIFFURES' in het logo
};

export const mat = {
  /* Loveli-verpakking: mat wit kunststof met een lichte glans */
  packaging: () => once('packaging', () => new MeshPhysicalMaterial({ color: 0xf6f5f2, roughness: .42, clearcoat: .35, clearcoatRoughness: .45 })),
  packagingGloss: () => once('packagingGloss', () => new MeshPhysicalMaterial({ color: 0xf8f8f6, roughness: .22, clearcoat: .7, clearcoatRoughness: .2 })),
  label: map => new MeshPhysicalMaterial({ map, transparent: true, roughness: .42, clearcoat: .35, clearcoatRoughness: .45, name: 'label' }),
  clearPlastic: () => once('clearPlastic', () => new MeshPhysicalMaterial({
    color: 0xffffff, roughness: .08, transmission: 1, thickness: .002, ior: 1.45, transparent: true, opacity: 1, side: DoubleSide,
  })),
  glass: () => once('glass', () => new MeshPhysicalMaterial({
    color: 0xf2f6f5, roughness: .03, transmission: 1, thickness: .001, ior: 1.5, transparent: true, side: DoubleSide,
  })),
  rubberWhite: () => once('rubberWhite', () => new MeshPhysicalMaterial({ color: 0xf1f0ec, roughness: .6, sheen: .3 })),

  /* Kappersspullen */
  black: () => once('black', () => new MeshPhysicalMaterial({ color: COLORS.ink, roughness: .5, clearcoat: .25, clearcoatRoughness: .5 })),
  blackGloss: () => once('blackGloss', () => new MeshPhysicalMaterial({ color: 0x101010, roughness: .18, clearcoat: .8, clearcoatRoughness: .15 })),
  softTouch: () => once('softTouch', () => new MeshStandardMaterial({ color: 0x1c1c1c, roughness: .82 })),
  rubber: () => once('rubber', () => new MeshStandardMaterial({ color: 0x232323, roughness: .9 })),
  carbon: () => once('carbon', () => new MeshPhysicalMaterial({ color: 0x1a1a1a, roughness: .38, clearcoat: .4, clearcoatRoughness: .3 })),
  steel: () => once('steel', () => new MeshStandardMaterial({ color: 0xdadcdf, metalness: 1, roughness: .2 })),
  chrome: () => once('chrome', () => new MeshStandardMaterial({ color: 0xf2f2f2, metalness: 1, roughness: .07 })),
  brushed: () => once('brushed', () => new MeshStandardMaterial({ color: 0xc9cbce, metalness: 1, roughness: .34 })),
  aluminium: () => once('aluminium', () => new MeshStandardMaterial({ color: 0xd6d8da, metalness: 1, roughness: .28 })),
  mirror: () => once('mirror', () => new MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: .02 })),
  ceramic: () => once('ceramic', () => new MeshPhysicalMaterial({ color: 0xe9e3da, roughness: .32, clearcoat: .5, clearcoatRoughness: .3 })),
  moss: () => once('moss', () => new MeshPhysicalMaterial({ color: COLORS.moss, roughness: .48, clearcoat: .3, clearcoatRoughness: .4 })),
  pink: () => once('pink', () => new MeshPhysicalMaterial({ color: COLORS.loveliPink, roughness: .5, clearcoat: .2 })),
  bristle: () => once('bristle', () => new MeshStandardMaterial({ color: 0x2b2724, roughness: .55 })),
  bristleLight: () => once('bristleLight', () => new MeshStandardMaterial({ color: 0xece6dc, roughness: .6 })),
  dye: () => once('dye', () => new MeshPhysicalMaterial({ color: 0x4a1f0e, roughness: .34, clearcoat: .5, clearcoatRoughness: .25 })),
  led: () => once('led', () => new MeshStandardMaterial({ color: 0xffffff, emissive: 0x9fd39a, emissiveIntensity: 1.2, roughness: .3 })),
  leather: () => once('leather', () => new MeshPhysicalMaterial({ color: 0x1b1b1b, roughness: .62, sheen: .4, sheenRoughness: .6, clearcoat: .15 })),
};
