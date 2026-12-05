/* De 3D-bibliotheek: alle modellen op een rij. Elk model is een functie die een three.js-groep
   teruggeeft, rechtop, op ware grootte (meters) en met het midden in de oorsprong.
   Modellen met een beweging hebben userData.pose = { label, apply(t) } met t van 0 (rust) tot 1.
   userData.view = { yaw, pitch } is de kijkhoek waarin het model het mooist is. */
import { loadAssets, loadSchultheisLogo } from './labels.js';
import * as loveli from './models/loveli.js';
import * as salon from './models/salon.js';

export const MODELS = [
  { id: 'loveli-deodorant', name: 'Deodorant', category: 'loveli', size: '75 ml', create: loveli.createDeodorant },
  { id: 'loveli-shampoo', name: 'Shampoo', category: 'loveli', size: '200 ml', create: loveli.createShampoo },
  { id: 'loveli-men-shampoo', name: 'Loveli.men shampoo', category: 'loveli', size: '200 ml', create: loveli.createMenShampoo },
  { id: 'loveli-conditioner', name: 'Conditioner', category: 'loveli', size: '200 ml', create: loveli.createConditioner },
  { id: 'loveli-leave-in', name: 'Leave-in conditioner', category: 'loveli', size: '100 ml', create: loveli.createLeaveIn },
  { id: 'loveli-hair-oil', name: 'Haarolie', category: 'loveli', size: '30 ml', create: loveli.createHairOil },
  { id: 'loveli-dry-shampoo', name: 'Droogshampoo', category: 'loveli', size: '40 g', create: loveli.createDryShampoo },
  { id: 'loveli-lip-balm', name: 'Lippenbalsem', category: 'loveli', size: '10 ml', create: loveli.createLipBalm },
  { id: 'loveli-face-mist', name: 'Face mist', category: 'loveli', size: '100 ml', create: loveli.createFaceMist },
  { id: 'salon-schaar', name: 'Kappersschaar', category: 'salon', size: '6 inch', create: salon.createScissors },
  { id: 'salon-kam', name: 'Knipkam', category: 'salon', size: '18 cm', create: salon.createComb },
  { id: 'salon-ronde-borstel', name: 'Ronde borstel', category: 'salon', size: '23 cm', create: salon.createRoundBrush },
  { id: 'salon-paddle-borstel', name: 'Paddle-borstel', category: 'salon', size: '24 cm', create: salon.createPaddleBrush },
  { id: 'salon-fohn', name: 'Föhn', category: 'salon', size: '23 cm', create: salon.createHairDryer },
  { id: 'salon-stijltang', name: 'Stijltang', category: 'salon', size: '27 cm', create: salon.createFlatIron },
  { id: 'salon-tondeuse', name: 'Tondeuse', category: 'salon', size: '17 cm', create: salon.createClipper },
  { id: 'salon-spuitfles', name: 'Waterverstuiver', category: 'salon', size: '300 ml', create: salon.createSprayBottle },
  { id: 'salon-handspiegel', name: 'Handspiegel', category: 'salon', size: '25 cm', create: salon.createHandMirror },
  { id: 'salon-verfkom', name: 'Verfkom met kwast', category: 'salon', size: 'Ø 14 cm', create: salon.createTintBowl },
  { id: 'salon-sectieklem', name: 'Sectieklem', category: 'salon', size: '12 cm', create: salon.createSectionClip },
  { id: 'salon-kappersstoel', name: 'Kappersstoel', category: 'salon', size: '95 cm', create: salon.createSalonChair },
];

/* Wacht hierop voor je een model maakt: lettertype en logo's moeten geladen zijn. */
let assets = null;
export const ready = () => (assets ||= Promise.all([loadAssets(), loadSchultheisLogo()]));

export function create(id, options) {
  const entry = MODELS.find(m => m.id === id);
  if (!entry) throw new Error(`Onbekend model: ${id}`);
  return entry.create(options);
}

export { loveli, salon };
