import type { ComponentChildren, HTMLAttributes } from 'preact';

/**
 * A chord you can tap to hear (diagram, sheet chord, bar). Focusable and announced as a button,
 * played by the app-wide [data-play] handler on click, Enter or Space.
 */
export function Playable({
  chord,
  easy,
  as: Tag = 'span',
  children,
  ...rest
}: { chord: string; easy?: boolean; as?: 'span' | 'div'; children: ComponentChildren } & HTMLAttributes<HTMLElement>) {
  return (
    <Tag data-play={chord} data-easy={easy ? '1' : '0'} role="button" tabIndex={0} {...(rest as object)}>
      {children}
    </Tag>
  );
}
