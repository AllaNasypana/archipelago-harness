/** Loading placeholder of a row of three `PillLink`s; hidden from assistive technology. */
export function PillLinkSkeletonRow() {
  return (
    <div aria-hidden="true" className="flex flex-wrap gap-2">
      <span className="skeleton h-8 w-20 rounded-full" />
      <span className="skeleton h-8 w-24 rounded-full" />
      <span className="skeleton h-8 w-14 rounded-full" />
    </div>
  );
}
