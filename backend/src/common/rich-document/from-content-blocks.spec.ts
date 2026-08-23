import type { RichLessonBlock } from '../../database/schema/learning-content';
import {
  contentBlocksToRichDocument,
  richDocumentToContentBlocks,
} from './from-content-blocks';
import {
  richDocumentQuestionIds,
  richDocumentToPlainText,
} from './rich-document';

const EVERY_VARIANT: RichLessonBlock[] = [
  { type: 'TEXT', text: 'An opening paragraph.' },
  { type: 'CODE', language: 'python', code: 'def add(a, b):\n    return a + b' },
  { type: 'MATH', latex: 'e^{i\\pi} + 1 = 0' },
  { type: 'IMAGE', fileId: 'courses/diagram.png', alt: 'A diagram' },
  {
    type: 'TABLE',
    headers: ['Input', 'Output'],
    rows: [
      ['1', '2'],
      ['3', '4'],
    ],
  },
  { type: 'QUESTION', questionId: 'question-abc' },
];

describe('content blocks to rich document', () => {
  it('maps a text block to a paragraph', () => {
    const [node] = contentBlocksToRichDocument([
      { type: 'TEXT', text: 'Hello' },
    ]);

    expect(node).toEqual({ type: 'p', children: [{ text: 'Hello' }] });
  });

  it('maps a code block to a code block preserving its language', () => {
    const [node] = contentBlocksToRichDocument([
      { type: 'CODE', language: 'rust', code: 'fn main() {}' },
    ]);

    expect(node).toMatchObject({ type: 'code_block', lang: 'rust' });
  });

  it('splits code into one line node per line', () => {
    const [node] = contentBlocksToRichDocument([
      { type: 'CODE', language: 'js', code: 'const a = 1;\nconst b = 2;' },
    ]);

    expect(node).toMatchObject({
      children: [
        { type: 'code_line', children: [{ text: 'const a = 1;' }] },
        { type: 'code_line', children: [{ text: 'const b = 2;' }] },
      ],
    });
  });

  it('maps maths to an equation node carrying the expression', () => {
    const [node] = contentBlocksToRichDocument([
      { type: 'MATH', latex: 'x^2' },
    ]);

    expect(node).toMatchObject({ type: 'equation', texExpression: 'x^2' });
  });

  it('maps an image preserving its file id and alt text', () => {
    const [node] = contentBlocksToRichDocument([
      { type: 'IMAGE', fileId: 'a/b.png', alt: 'Alt' },
    ]);

    expect(node).toMatchObject({
      type: 'img',
      fileId: 'a/b.png',
      alt: 'Alt',
    });
  });

  it('maps a table to header and body rows', () => {
    const [node] = contentBlocksToRichDocument([
      { type: 'TABLE', headers: ['H1'], rows: [['R1']] },
    ]);

    expect(node).toMatchObject({
      type: 'table',
      children: [
        { type: 'tr', children: [{ type: 'th' }] },
        { type: 'tr', children: [{ type: 'td' }] },
      ],
    });
  });

  it('maps an inline question to an element that keeps its question id', () => {
    const [node] = contentBlocksToRichDocument([
      { type: 'QUESTION', questionId: 'q-1' },
    ]);

    expect(node).toMatchObject({
      type: 'inline_question',
      questionId: 'q-1',
    });
  });

  it('keeps inline question ids discoverable after conversion', () => {
    const document = contentBlocksToRichDocument(EVERY_VARIANT);

    expect(richDocumentQuestionIds(document)).toEqual(['question-abc']);
  });

  it('never produces an empty document', () => {
    expect(contentBlocksToRichDocument([])).toEqual([
      { type: 'p', children: [{ text: '' }] },
    ]);
  });

  it('drops a block it does not recognise rather than throwing', () => {
    const withStranger: RichLessonBlock[] = [{ type: 'TEXT', text: 'kept' }];
    const strangers: unknown[] = [...withStranger, { type: 'WHAT_IS_THIS' }];

    const document = contentBlocksToRichDocument(
      strangers as RichLessonBlock[],
    );

    expect(document).toHaveLength(1);
  });
});

describe('idempotency', () => {
  it('returns an already-converted document unchanged', () => {
    const once = contentBlocksToRichDocument(EVERY_VARIANT);
    const twice = contentBlocksToRichDocument(once as never);

    expect(twice).toEqual(once);
  });

  it('is stable across three passes', () => {
    const once = contentBlocksToRichDocument(EVERY_VARIANT);
    const thrice = contentBlocksToRichDocument(
      contentBlocksToRichDocument(once as never) as never,
    );

    expect(thrice).toEqual(once);
  });
});

describe('reversibility', () => {
  it('round-trips every variant back to the legacy format', () => {
    const document = contentBlocksToRichDocument(EVERY_VARIANT);
    const back = richDocumentToContentBlocks(document);

    expect(back).toEqual(EVERY_VARIANT);
  });

  it('round-trips a document that mixes every variant twice over', () => {
    const doubled = [...EVERY_VARIANT, ...EVERY_VARIANT];
    const back = richDocumentToContentBlocks(
      contentBlocksToRichDocument(doubled),
    );

    expect(back).toEqual(doubled);
  });
});

describe('plain text projection', () => {
  it('reads the prose out of a converted document', () => {
    const document = contentBlocksToRichDocument([
      { type: 'TEXT', text: 'First.' },
      { type: 'TEXT', text: 'Second.' },
    ]);

    expect(richDocumentToPlainText(document)).toBe('First.\n\nSecond.');
  });

  it('includes maths expressions and excludes images', () => {
    const document = contentBlocksToRichDocument([
      { type: 'MATH', latex: 'x^2' },
      { type: 'IMAGE', fileId: 'a.png', alt: 'ignored' },
    ]);

    const text = richDocumentToPlainText(document);
    expect(text).toContain('x^2');
    expect(text).not.toContain('a.png');
  });
});
