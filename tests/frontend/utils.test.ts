// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { exportToCsv } from '../../src/shared/utils';

describe('exportToCsv', () => {
  let createdBlob: Blob | null = null;
  let clickCount = 0;

  beforeEach(() => {
    const originalCreateElement = document.createElement.bind(document);
    createdBlob = null;
    clickCount = 0;

    vi.spyOn(URL, 'createObjectURL').mockImplementation((blob: Blob | MediaSource) => {
      createdBlob = blob as Blob;
      return 'blob:fitmanager-csv';
    });
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    vi.spyOn(document, 'createElement').mockImplementation(((tagName: string) => {
      const element = originalCreateElement(tagName);

      if (tagName.toLowerCase() === 'a') {
        element.click = (() => {
          clickCount += 1;
        }) as typeof element.click;
      }

      return element;
    }) as typeof document.createElement);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('creates Excel-friendly UTF-8 CSV files with semicolons and escaped values', async () => {
    exportToCsv(
      [
        {
          name: 'Олена',
          note: 'A;B',
          details: 'рядок "1"\nрядок 2',
          meta: { level: 1 },
        },
      ],
      'athletes',
    );

    expect(clickCount).toBe(1);
    expect(createdBlob).not.toBeNull();

    const bytes = new Uint8Array(await createdBlob!.arrayBuffer());
    const content = new TextDecoder().decode(bytes.slice(3));

    expect(Array.from(bytes.slice(0, 3))).toEqual([239, 187, 191]);
    expect(content).toContain('name;note;details;meta');
    expect(content).toContain('"A;B"');
    expect(content).toContain('"рядок ""1""\nрядок 2"');
    expect(content).toContain('"{""level"":1}"');
  });
});
