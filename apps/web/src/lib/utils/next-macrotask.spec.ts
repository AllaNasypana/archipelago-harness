import { nextMacrotask } from './next-macrotask';

describe('nextMacrotask', () => {
  it('resolves after a timer queued before it and after pending microtasks (AC-7)', async () => {
    const order: string[] = [];
    setTimeout(() => order.push('timer'));
    void Promise.resolve().then(() => order.push('microtask'));

    await nextMacrotask();
    order.push('resolved');

    expect(order).toEqual(['microtask', 'timer', 'resolved']);
  });
});
