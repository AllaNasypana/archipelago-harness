let saves: typeof import('@/lib/utils/dashboard-save-store');
let client: typeof import('./instrumentation-client');

/** Each case has its own document: the store is module state. */
beforeEach(async () => {
  vi.resetModules();
  saves = await import('@/lib/utils/dashboard-save-store');
  client = await import('./instrumentation-client');
});

describe('onRouterTransitionStart (US-08-13-web AC-2)', () => {
  it('has noted nothing before the first navigation (AC-2)', () => {
    expect(saves.getNavigationNote()).toBeNull();
  });

  it.each(['push', 'replace'] as const)('notes the current count on %s (AC-2)', (type) => {
    saves.reportDashboardSave();
    saves.reportDashboardSave();

    client.onRouterTransitionStart('/en/dashboard', type);

    expect(saves.getNavigationNote()).toBe(saves.getDashboardSaves());
  });

  it('notes the earliest date on traverse (AC-2)', () => {
    saves.reportDashboardSave();

    client.onRouterTransitionStart('/en/dashboard', 'traverse');

    expect(saves.getNavigationNote()).toBe(0);
  });
});
