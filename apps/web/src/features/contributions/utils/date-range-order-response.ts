/** The `400` for a reversed `from`/`to`: it never reaches NestJS (D-04-02). */
export function dateRangeOrderResponse(): Response {
  return Response.json(
    {
      code: 'validation_failed',
      fieldErrors: { from: ['date_range_order'], to: ['date_range_order'] },
    },
    { status: 400 },
  );
}
