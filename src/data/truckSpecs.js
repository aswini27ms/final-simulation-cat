// Caterpillar mining truck specifications (real-world dimensions, scaled units = meters)
// Source: Cat product brochures (length/width/height/payload).
// `bodyColor` keeps every truck unmistakably Cat-yellow; `accent` differentiates them in UI.

export const TRUCK_SPECS = {
  CAT_797F: {
    code: 'CAT_797F',
    name: 'Cat 797F',
    class: 'Ultra-class haul truck',
    length: 14.8, width: 9.5, height: 7.0,
    bedLength: 9.5, bedWidth: 8.6, bedHeight: 3.2,
    wheelRadius: 2.05, wheelWidth: 1.2,
    cabLength: 3.0, cabWidth: 3.4, cabHeight: 2.6,
    payload_t: 363,
    accent: '#FFCD11',
  },
  CAT_793F: {
    code: 'CAT_793F',
    name: 'Cat 793F',
    class: 'Mining haul truck',
    length: 13.8, width: 7.7, height: 6.5,
    bedLength: 8.7, bedWidth: 7.0, bedHeight: 3.0,
    wheelRadius: 1.85, wheelWidth: 1.05,
    cabLength: 2.8, cabWidth: 2.9, cabHeight: 2.4,
    payload_t: 227,
    accent: '#FFB100',
  },
  CAT_789D: {
    code: 'CAT_789D',
    name: 'Cat 789D',
    class: 'Mining haul truck',
    length: 13.2, width: 7.5, height: 6.0,
    bedLength: 8.0, bedWidth: 6.8, bedHeight: 2.7,
    wheelRadius: 1.7, wheelWidth: 1.0,
    cabLength: 2.6, cabWidth: 2.8, cabHeight: 2.3,
    payload_t: 195,
    accent: '#E87722',
  },
  CAT_785D: {
    code: 'CAT_785D',
    name: 'Cat 785D',
    class: 'Mining haul truck',
    length: 11.5, width: 6.6, height: 5.6,
    bedLength: 7.2, bedWidth: 6.0, bedHeight: 2.5,
    wheelRadius: 1.5, wheelWidth: 0.9,
    cabLength: 2.4, cabWidth: 2.6, cabHeight: 2.1,
    payload_t: 142,
    accent: '#D63832',
  },
  CAT_777G: {
    code: 'CAT_777G',
    name: 'Cat 777G',
    class: 'Off-highway truck',
    length: 10.4, width: 6.1, height: 5.0,
    bedLength: 6.5, bedWidth: 5.4, bedHeight: 2.2,
    wheelRadius: 1.3, wheelWidth: 0.8,
    cabLength: 2.2, cabWidth: 2.4, cabHeight: 2.0,
    payload_t: 100,
    accent: '#B59563',
  },
};

export function specFor(code) {
  return TRUCK_SPECS[code] || TRUCK_SPECS.CAT_777G;
}
