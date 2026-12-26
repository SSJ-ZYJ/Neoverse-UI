import { attachLayoutReflow, observePresenceExit } from '@neoverse-ui/motion';
import {
  type ComponentPropsWithRef,
  cloneElement,
  type ReactElement,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

type UploadRow = ReactElement<ComponentPropsWithRef<'li'>>;

export function UploadList({ children }: { children: UploadRow[] }) {
  const list = useRef<HTMLUListElement>(null);
  const [previous, setPrevious] = useState(children);
  const [rows, setRows] = useState(children);

  useLayoutEffect(() => {
    const group = list.current;
    if (group) return attachLayoutReflow(group, group, '.ui-file-upload__item');
  }, []);

  // Keep the keyed subtree in its slot only for its foreground exit. The live
  // value drives every action, and a returning key cancels its pending retirement.
  if (previous !== children) {
    setPrevious(children);
    let next = children;
    if (rows.length !== children.length || rows.some((row, i) => row.key !== children[i]?.key)) {
      const keys = new Set(children.map((row) => row.key));
      next = children.slice();
      rows.forEach((row, index) => {
        if (keys.has(row.key)) return;
        const retired: UploadRow = row.props.inert
          ? row
          : cloneElement(row, {
              className: 'ui-file-upload__item nv-vanish',
              inert: true,
              'aria-hidden': true,
              ref: (element) => {
                if (!element) return;
                return observePresenceExit(element, () => {
                  setRows((current) => current.filter((entry) => entry !== retired));
                });
              },
            });
        next.splice(index, 0, retired);
      });
    }
    setRows(next);
  }

  return (
    <ul ref={list} className="ui-file-upload__list" aria-hidden={!children.length || undefined}>
      {rows}
    </ul>
  );
}
