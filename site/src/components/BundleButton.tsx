import { toggleInBundle, useBundle } from '../lib/bundle';

interface Props {
  plugin: string;
  describe?: string;
  className?: string;
}

export function BundleButton({ plugin, describe, className }: Props) {
  const isAdded = useBundle().includes(plugin);
  return (
    <button
      type="button"
      className={className}
      data-copied={isAdded || undefined}
      onClick={() => toggleInBundle(plugin)}
    >
      {isAdded ? 'In bundle ✓' : 'Add to bundle'}
      {describe && <span className="visually-hidden"> {describe}</span>}
    </button>
  );
}
