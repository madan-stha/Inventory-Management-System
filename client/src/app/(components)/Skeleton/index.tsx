/** A placeholder block. Size it like the content it stands in for. */
const Skeleton = ({ className = "" }: { className?: string }) => (
  <div
    className={`animate-pulse rounded-md bg-sunken motion-reduce:animate-none ${className}`}
    aria-hidden
  />
);

export default Skeleton;
