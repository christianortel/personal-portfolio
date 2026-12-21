import { useEffect } from "react";
import { Coins, X } from "lucide-react";
import type { PhoneProps } from "./Phone";
import { isFurnishing, previewLocation } from "./loftProgress";
import { funds, goods, marketPrice, purchase, type Journey } from "./progress";
import "./loftPreview.css";

type Props = {
  id: string;
  journey: Journey;
  coins: number;
  update: PhoneProps["update"];
  onClose: () => void;
};

export function LoftPreview({ id, journey, coins, update, onClose }: Props) {
  const item = goods.find((g) => g.id === id);
  const owned = journey.owned.includes(id);
  // Rebuild from the committed journey, not the pre-purchase render. This
  // also handles an item earned elsewhere while the preview is open.
  useEffect(() => {
    if (owned) onClose();
  }, [owned, onClose]);
  if (!isFurnishing(id) || !item?.price || owned) return null;

  const price = marketPrice(journey, item.price);
  const short = price - funds(journey, coins);
  return (
    <section className="loft-preview" aria-label="Loft preview">
      <div>
        <small>Preview · {previewLocation(id, journey.mirror).spot}</small>
        <strong>{item.label}</strong>
      </div>
      <button
        className="action"
        disabled={short > 0}
        aria-label={
          short > 0
            ? `Need ${short} more for ${item.label} at ${price} coins`
            : `Buy ${item.label} for ${price} coins`
        }
        onClick={() => update((d) => purchase(d, id, coins))}
      >
        <Coins size={16} />
        {short > 0 ? `${short} short` : `Buy · ${price}`}
      </button>
      <button
        className="surface"
        title="Cancel preview"
        aria-label="Cancel preview"
        onClick={onClose}
      >
        <X size={18} />
      </button>
    </section>
  );
}
