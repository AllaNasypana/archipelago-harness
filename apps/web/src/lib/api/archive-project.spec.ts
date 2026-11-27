// @vitest-environment node
import { getLiveAccessToken } from './live-access-token';
import { archiveProject } from './archive-project';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const fetchMock = vi.fn<typeof fetch>();
const ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const projectDto = {
  id: ID,
  name: 'Health',
  description: null,
  priority: 'P1',
  status: 'archived',
  version: 4,
};

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  vi.mocked(getLiveAccessToken).mockReset().mockResolvedValue({ ok: true, data: 'ACCESS' });
  fetchMock
    .mockReset()
    .mockResolvedValue(new Response(JSON.stringify(projectDto), { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('archiveProject (AC-6)', () => {
  it('POSTs to the archive path of the Project and returns its id', async () => {
    expect(await archiveProject(ID)).toEqual({ ok: true, data: { id: ID } });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`http://localhost:3001/api/v1/projects/${ID}/archive`);
    expect(init.method).toBe('POST');
  });

  it('encodes the id in the path', async () => {
    await archiveProject('a/b?c');

    expect((fetchMock.mock.calls[0] as [string])[0]).toBe(
      'http://localhost:3001/api/v1/projects/a%2Fb%3Fc/archive',
    );
  });
});
