/** Only plain decimal digits become a number; everything else stays a string and fails `is_int`. */
export const digitsToNumber = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
