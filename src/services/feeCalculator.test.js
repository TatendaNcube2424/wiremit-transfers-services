'use strict';

const {
  calculateFee,
  calculateTransferAmounts,
} = require('./feeCalculator');

describe('calculateFee', () => {
  test.each([
    [10, 2],
    [50, 2],
    [66.66, 2],
    [66.67, 2],
    [66.83, 2],
    [66.84, 2.01],
    [80.75, 2.42],
    [100, 3],
    [250.25, 7.51],
    [725.4, 21.76],
    [999.99, 30],
    [1000, 30],
  ])('calculates the fee for %s as %s', (amount, expectedFee) => {
    expect(calculateFee(amount)).toBe(expectedFee);
  });

  test('rounds a half cent up to the next cent', () => {
    expect(calculateFee(100.5)).toBe(3.02);
  });

  test('accepts a two-decimal string returned by a NUMERIC database column', () => {
    expect(calculateFee('250.25')).toBe(7.51);
  });
});

describe('calculateTransferAmounts', () => {
  test('returns normalized amount, fee, and total', () => {
    expect(calculateTransferAmounts('80.75')).toEqual({
      amount: 80.75,
      fee: 2.42,
      total: 83.17,
    });
  });

  test('adds amount and fee in cents without a floating-point artifact', () => {
    expect(calculateTransferAmounts(250.25).total).toBe(257.76);
  });
});

describe('amount validation', () => {
  test.each([9.99, 1000.01, 0, -10])('rejects an out-of-range amount: %s', (amount) => {
    expect(() => calculateFee(amount)).toThrow(RangeError);
  });

  test.each([10.001, '12.345', 'abc', '', '10.', NaN, Infinity])(
    'rejects an invalid monetary amount: %s',
    (amount) => {
      expect(() => calculateFee(amount)).toThrow();
    },
  );

  test('rejects a value whose cents cannot be represented safely', () => {
    expect(() => calculateFee('9007199254740991.00')).toThrow('Amount is too large');
  });

  test.each([null, undefined, {}, []])('rejects a non-money type: %p', (amount) => {
    expect(() => calculateFee(amount)).toThrow(TypeError);
  });

  test.each([10, 1000, '10.00', '1000.00'])(
    'accepts the inclusive transfer boundary: %s',
    (amount) => {
      expect(() => calculateFee(amount)).not.toThrow();
    },
  );
});
