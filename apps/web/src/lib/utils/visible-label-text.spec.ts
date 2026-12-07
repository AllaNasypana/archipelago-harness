import { visibleLabelText } from './visible-label-text';

function label(html: string): HTMLLabelElement {
  const node = document.createElement('label');
  node.innerHTML = html;
  return node;
}

describe('visibleLabelText', () => {
  it('reads the label text', () => {
    expect(visibleLabelText(label('Project'))).toBe('Project');
  });

  it('leaves out the aria-hidden required marker and keeps the label intact', () => {
    const node = label('Project<span aria-hidden="true"> *</span>');

    expect(visibleLabelText(node)).toBe('Project');
    expect(node.textContent).toBe('Project *');
  });
});
