import { render, screen } from '@testing-library/react';
import { TestProviders } from '@/test/render-with-i18n';
import { useProjectListCreateVisibility } from '../hooks/use-project-list-create-visibility';
import { ProjectListCreateAction } from './project-list-create-action';

vi.mock('../hooks/use-project-list-create-visibility', () => ({
  useProjectListCreateVisibility: vi.fn(),
}));

const visible = vi.mocked(useProjectListCreateVisibility);
const NAME = { en: 'Create Project', uk: 'Створити проєкт' } as const;

beforeEach(() => {
  visible.mockReset().mockReturnValue(true);
});

function renderAction(locale: 'en' | 'uk' = 'en') {
  return render(
    <TestProviders locale={locale}>
      <ProjectListCreateAction locale={locale} />
    </TestProviders>,
  );
}

describe('ProjectListCreateAction', () => {
  it.each(['en', 'uk'] as const)(
    'links Create to /%s/projects/create when the hook says visible (AC-5)',
    (locale) => {
      renderAction(locale);

      expect(screen.getByRole('link', { name: NAME[locale] })).toHaveAttribute(
        'href',
        `/${locale}/projects/create`,
      );
    },
  );

  it('renders nothing when the hook says hidden: the empty block or a session end (AC-5)', () => {
    visible.mockReturnValue(false);

    const { container } = renderAction();

    expect(visible).toHaveBeenCalled();
    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('is full width below sm, with the plus icon (AC-5, NFR-006)', () => {
    renderAction();

    const link = screen.getByRole('link', { name: 'Create Project' });
    expect(link).toHaveClass('w-full', 'sm:w-auto');
    expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});
