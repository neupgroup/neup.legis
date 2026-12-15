'use client';

import * as React from 'react';
import { cn } from '@neup/core/utils';

type CardGroupProps = React.HTMLAttributes<HTMLDivElement>;
type CardGroupItemProps = React.HTMLAttributes<HTMLDivElement> & { children: React.ReactNode };

// Groups card items and updates their segment position when they expand.
export function CardGroup({ className, children, ...props }: CardGroupProps) {
  const [detachedItems, setDetachedItems] = React.useState<Set<string>>(() => new Set());
  const measurements = React.useRef(new Map<string, { element: HTMLElement; collapsedHeight: number; expanded: boolean }>());

  const updateItem = React.useCallback((id: string, element: HTMLElement, expanded: boolean) => {
    const existing = measurements.current.get(id);
    measurements.current.set(id, {
      element,
      expanded,
      collapsedHeight: existing?.collapsedHeight ?? element.getBoundingClientRect().height,
    });
    const item = measurements.current.get(id)!;
    const shouldDetach = item.expanded && element.getBoundingClientRect().height > item.collapsedHeight * 2;
    setDetachedItems((current) => {
      if (current.has(id) === shouldDetach) return current;
      const next = new Set(current);
      if (shouldDetach) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  const items = React.Children.toArray(children).filter(React.isValidElement);
  const visibleItems = items.filter((child) => !(child.props as CardGroupItemProps).hidden);
  const itemIds = visibleItems.map((child, index) => child.key?.toString() ?? `card-${index}`);

  return (
    <div className={cn('flex w-full flex-col gap-1', className)} {...props}>
      {visibleItems.map((child, index) => {
        const item = child as React.ReactElement<CardGroupItemProps>;
        const id = item.key?.toString() ?? `card-${index}`;
        const detached = detachedItems.has(id);
        const previousDetached = index > 0 && detachedItems.has(itemIds[index - 1]);
        const nextDetached = index < visibleItems.length - 1 && detachedItems.has(itemIds[index + 1]);
        const position = detached ? 'standalone' : previousDetached ? 'first' : nextDetached ? 'last' : visibleItems.length === 1 ? 'standalone' : index === 0 ? 'first' : index === visibleItems.length - 1 ? 'last' : 'middle';
        return React.cloneElement(item, {
          __cardId: id,
          __detached: detached,
          __position: position,
          __onMeasure: updateItem,
        } as Partial<CardGroupItemProps>);
      })}
    </div>
  );
}

type SegmentedCardPosition = 'first' | 'middle' | 'last' | 'standalone';
type InternalCardGroupItemProps = CardGroupItemProps & {
  __cardId?: string;
  __detached?: boolean;
  __position?: SegmentedCardPosition;
  __onMeasure?: (id: string, element: HTMLElement, expanded: boolean) => void;
};

// Provides a full width surface and reports size changes to its parent group.
export function CardGroupItem({ className, children, __cardId = 'card', __detached = false, __position = 'standalone', __onMeasure, ...props }: InternalCardGroupItemProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const measureRef = React.useRef(__onMeasure);
  measureRef.current = __onMeasure;

  React.useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let expanded = false;
    const report = () => measureRef.current?.(__cardId, element, expanded);
    report();
    const observer = new ResizeObserver(report);
    observer.observe(element);
    const expandable = Array.from(element.querySelectorAll<HTMLElement>('[data-card-expand], [aria-expanded]'));
    const onExpand = (event: Event) => {
      const target = event.target as HTMLElement;
      expanded = target.getAttribute('aria-expanded') === 'true';
      requestAnimationFrame(report);
    };
    expandable.forEach((node) => node.addEventListener('click', onExpand));
    return () => {
      observer.disconnect();
      expandable.forEach((node) => node.removeEventListener('click', onExpand));
    };
  }, [__cardId]);

  const radius = {
    first: 'rounded-t-[24px] rounded-b-[6px]',
    middle: 'rounded-[6px]',
    last: 'rounded-t-[6px] rounded-b-[24px]',
    standalone: 'rounded-[24px]',
  }[__detached ? 'standalone' : __position];

  return (
    <div ref={ref} className={cn('w-full bg-card p-4 text-card-foreground transition-[border-radius,margin] duration-250 motion-reduce:transition-none', radius, __detached && 'my-2', className)} {...props}>
      {children}
    </div>
  );
}
