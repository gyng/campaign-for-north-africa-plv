// A few big words when a town that matters changes hands. They stay a moment and go by themselves.
import { useDesk } from "./desk.ts";

export function Banner() {
  const { banner } = useDesk();
  return (
    banner && (
      <p key={banner.id} className={`banner ${banner.tone}`} role="status">
        {banner.text}
      </p>
    )
  );
}
