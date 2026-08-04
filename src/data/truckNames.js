export function alphaLabel(index) {
  let label = '';
  let n = index + 1;
  while (n > 0) {
    n -= 1;
    label = String.fromCharCode(65 + (n % 26)) + label;
    n = Math.floor(n / 26);
  }
  return label;
}

export function truckDisplayName(index) {
  return `Truck_${alphaLabel(index)}`;
}
