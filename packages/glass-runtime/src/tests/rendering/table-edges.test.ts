import { afterEach, describe, expect, it, vi } from 'vitest';
import { getTableOuterRect } from '../../table-edges';

const rect = (left: number, top: number, width: number, height: number): DOMRect => ({
  left,
  top,
  width,
  height,
  right: left + width,
  bottom: top + height,
  x: left,
  y: top,
  toJSON: () => ({}),
});

const place = (element: Element, geometry: DOMRect): void => {
  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(geometry);
};

describe('table edge geometry', () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  it('keeps a caption outside the table silhouette', () => {
    const table = document.createElement('table');
    document.body.append(table);
    const caption = table.createCaption();
    const row = table.insertRow();
    place(caption, rect(20, 20, 200, 20));
    place(row, rect(20, 48, 200, 40));

    const outer = getTableOuterRect(table, rect(20, 20, 200, 68));
    expect([outer.left, outer.top, outer.right, outer.bottom]).toEqual([20, 48, 220, 88]);
    // Some browsers already exclude the caption from this rectangle.
    expect(getTableOuterRect(table, rect(20, 48, 200, 40)).top).toBe(48);
  });

  it('skips row measurements when the caption sits outside the scrolling surface', () => {
    const table = document.createElement('table');
    document.body.append(table);
    const caption = table.createCaption();
    place(caption, rect(20, 10, 200, 20));
    const row = table.insertRow();
    const measure = vi.spyOn(row, 'getBoundingClientRect');
    const outer = rect(20, 40, 200, 80);
    expect(getTableOuterRect(table, outer)).toBe(outer);
    expect(measure).not.toHaveBeenCalled();
  });

  it('leaves a bottom caption outside the last visible row even with hidden rows', () => {
    const table = document.createElement('table');
    document.body.append(table);
    place(table.createCaption(), rect(20, 110, 200, 20));
    place(table.insertRow(), rect(20, 20, 200, 80));
    place(table.insertRow(), rect(0, 0, 0, 0));
    const outer = getTableOuterRect(table, rect(20, 20, 200, 110));
    expect([outer.top, outer.bottom, outer.height]).toEqual([20, 100, 80]);
  });
});
