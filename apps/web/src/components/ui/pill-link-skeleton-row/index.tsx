const PILL_WIDTHS = ['w-20', 'w-24', 'w-14'];

/** Loading placeholder of a row of `PillLink`s; hidden from assistive technology. */
export function PillLinkSkeletonRow({ count = 3 }: { count?: number }) {
  return (
    <div aria-hidden="true" className="flex flex-wrap gap-2">
      {PILL_WIDTHS.slice(0, count).map((width) => (
        <span key={width} className={`skeleton h-8 rounded-full ${width}`} />
      ))}
    </div>
  );
}
