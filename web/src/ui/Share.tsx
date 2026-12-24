// Sends somebody the link to a set-up: through the telephone's own list of ways, or else over the clipboard.
import { Check, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { t } from "../lang/index.ts";

/** Milliseconds that the button says it worked. */
const SAID = 2500;

async function send(title: string, url: string): Promise<"sent" | "copied" | "refused"> {
  // Computers have such a list too, but there a copied link is quicker.
  if (matchMedia("(pointer: coarse)").matches && "share" in navigator)
    try {
      await navigator.share({ title, url });
      return "sent";
    } catch (e) {
      // The player closed the list.
      if (e instanceof DOMException && e.name === "AbortError") return "sent";
    }
  try {
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "refused";
  }
}

export function Share({ title, link }: { title: string; link: string }) {
  /** The link that was copied. Another choice makes another link, which was not. */
  const [copied, setCopied] = useState("");
  const [refused, setRefused] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(""), SAID);
    return () => clearTimeout(timer);
  }, [copied]);
  // In the button's place, so that nothing moves.
  if (refused)
    return (
      <input
        readOnly
        autoFocus
        value={link}
        aria-label={t("Link to copy")}
        onFocus={(e) => e.currentTarget.select()}
      />
    );
  const done = copied === link;
  return (
    <button
      className="big"
      onClick={async () => {
        const how = await send(title, link);
        if (how === "copied") setCopied(link);
        setRefused(how === "refused");
      }}
    >
      {done ? <Check size={16} /> : <Share2 size={16} />}
      <span aria-live="polite">{t(done ? "Link copied" : "Share")}</span>
    </button>
  );
}
