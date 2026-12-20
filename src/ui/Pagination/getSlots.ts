export type Slot =
  | { kind: 'dot'; page: number; tone: 'active' | 'normal' }
  | { kind: 'ellipsis'; side: 'start' | 'end' };

export function getSlots(page: number, pageCount: number): Slot[] {
  const dot = (index: number): Slot => ({
    kind: 'dot',
    page: index,
    tone: index === page ? 'active' : 'normal'
  });
  if (pageCount <= 4)
    return Array.from({ length: pageCount }, (_, index) => dot(index));
  const middle = page > 1 && page < pageCount - 2;
  return [
    dot(0),
    dot(1),
    {
      kind: 'ellipsis',
      side: middle || page >= pageCount - 2 ? 'start' : 'end'
    },
    ...(middle ? [dot(page), { kind: 'ellipsis', side: 'end' } as Slot] : []),
    dot(pageCount - 2),
    dot(pageCount - 1)
  ];
}
