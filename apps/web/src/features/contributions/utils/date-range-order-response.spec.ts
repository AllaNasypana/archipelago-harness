import { dateRangeOrderResponse } from './date-range-order-response';

describe('dateRangeOrderResponse (US-04-06-web AC-3)', () => {
  it('is a 400 validation_failed with date_range_order under from and to (AC-3)', async () => {
    const response = dateRangeOrderResponse();

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: { from: ['date_range_order'], to: ['date_range_order'] },
    });
  });
});
