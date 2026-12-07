import en from './en.json';
import uk from './uk.json';

type Fields = { selectSearch?: string; selectNoMatches?: string };
const fields = (messages: unknown) => (messages as { fields: Fields }).fields;

describe('Select search strings (AC-7, BR-032)', () => {
  it('has fields.selectSearch in en and uk', () => {
    expect(fields(en).selectSearch).toBe('Search');
    expect(fields(uk).selectSearch).toBe('Пошук');
  });

  it('has fields.selectNoMatches in en and uk', () => {
    expect(fields(en).selectNoMatches).toBe('No matches');
    expect(fields(uk).selectNoMatches).toBe('Нічого не знайдено');
  });
});

describe('Project search strings (AC-7, P-12, BR-032)', () => {
  const form = (messages: unknown) =>
    (messages as { goals: { form: { projectSearch?: string } } }).goals.form;
  const filters = (messages: unknown) =>
    (messages as { goals: { list: { filters: { projectSearch?: string } } } }).goals.list.filters;

  it('has goals.form.projectSearch in en and uk, with U+2026', () => {
    expect(form(en).projectSearch).toBe('Search projects\u2026');
    expect(form(uk).projectSearch).toBe('Пошук проєктів\u2026');
  });

  it('has goals.list.filters.projectSearch in en and uk, with U+2026', () => {
    expect(filters(en).projectSearch).toBe('Search projects\u2026');
    expect(filters(uk).projectSearch).toBe('Пошук проєктів\u2026');
  });
});
