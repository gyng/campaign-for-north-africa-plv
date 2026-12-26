// The controls every panel is made from. Behaviour and accessibility come from Radix, looks from the files in css.
import { Settings as Cog } from "lucide-react";
import { Slider as Slide, Switch as Flip, ToggleGroup, Tooltip } from "radix-ui";
import { type CSSProperties, type ReactElement, type ReactNode, useEffect, useState } from "react";
import { t } from "../lang/index.ts";

export function Tip({ text, keys, children }: { text: ReactNode; keys?: string; children: ReactElement }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content className="tip" sideOffset={6} collisionPadding={10}>
          {text}
          {keys && <kbd>{keys}</kbd>}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

/** Turns while somebody else does the work. */
export function Gear({ on, size = 15 }: { on: boolean; size?: number }) {
  return <Cog className={`gear ${on ? "turns" : ""}`} size={size} aria-hidden="true" />;
}

/** An icon with no words. The tooltip is its name. */
export function Icon({
  name,
  about,
  keys,
  on,
  mark,
  auto,
  fresh,
  onClick,
  children,
}: {
  name: string;
  about?: string;
  keys?: string;
  on?: boolean;
  /** What the to-do list calls it, to light it up. */
  mark?: string;
  /** The staff see to it by themselves. */
  auto?: boolean;
  /** Something new is in it. */
  fresh?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Tip
      text={
        about ? (
          <>
            <b>{t(name)}</b>
            <br />
            {t(about)}
          </>
        ) : (
          t(name)
        )
      }
      keys={keys}
    >
      <button
        className={`icon ${on ? "on" : ""}`}
        aria-label={t(name)}
        data-for={mark}
        aria-pressed={on}
        onClick={onClick}
      >
        {children}
        {auto && <Gear on size={12} />}
        {fresh && <span className="new" />}
      </button>
    </Tip>
  );
}

export function Choice({
  name,
  keys,
  options,
  value,
  usual,
  onPick,
  mark,
}: {
  name: string;
  keys?: string;
  options: readonly { name: string; about?: string }[];
  value: number;
  /** The one that is recommended. */
  usual?: number;
  onPick: (i: number) => void;
  mark?: string;
}) {
  return (
    <ToggleGroup.Root
      className="choice"
      data-for={mark}
      type="single"
      aria-label={name}
      value={String(value)}
      onValueChange={(v) => v && onPick(Number(v))}
    >
      {options.map((o, i) => (
        <Tip key={o.name} text={o.about ? t(o.about) : `${t(name)}: ${t(o.name)}`} keys={keys}>
          <span>
            <ToggleGroup.Item value={String(i)}>
              {t(o.name)}
              {i === usual && <small>Recommended</small>}
            </ToggleGroup.Item>
          </span>
        </Tip>
      ))}
    </ToggleGroup.Root>
  );
}

/** Milliseconds after which an order that changed nothing lets go of the thumb. */
const SETTLE = 900;

/** One of several texts, in the room that the longest needs, so that nothing moves when another is chosen. */
export function Steady({ texts, now }: { texts: string[]; now: number }) {
  return (
    <p className="steady">
      {texts.map((text, i) => (
        <span key={text} aria-hidden={i !== now}>
          {text}
        </span>
      ))}
    </p>
  );
}

export function Slider({
  name,
  value,
  text,
  onChange,
}: {
  name: string;
  value: number;
  /** With a function the slider is an order: it goes out once, when the thumb is let go. */
  text: string | ((v: number) => string);
  onChange: (v: number) => void;
}) {
  const order = typeof text === "function";
  /** Where the thumb is until the war has caught up with it. */
  const [held, hold] = useState<number | null>(null);
  useEffect(() => hold(null), [value]);
  const [sent, send] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => hold(null), SETTLE);
    return () => clearTimeout(timer);
  }, [sent]);
  const shown = held ?? value;
  return (
    <div className="slide">
      <span>{t(name)}</span>
      <Slide.Root
        value={[Math.round(shown * 100)]}
        max={100}
        step={5}
        onValueChange={([v]) => (order ? hold(v / 100) : onChange(v / 100))}
        onValueCommit={([v]) => {
          if (!order) return;
          onChange(v / 100);
          send((n) => n + 1);
        }}
      >
        <Slide.Track>
          <Slide.Range />
        </Slide.Track>
        <Slide.Thumb aria-label={name} />
      </Slide.Root>
      <span>{order ? text(shown) : text}</span>
    </div>
  );
}

export function Switch({
  name,
  tip,
  keys,
  on,
  onChange,
  mark,
}: {
  mark?: string;
  name: string;
  tip?: string;
  keys?: string;
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <Tip text={t(tip ?? name)}>
      <label className="switch" data-for={mark}>
        <span>
          {t(name)}
          {keys && <kbd>{keys}</kbd>}
        </span>
        <Flip.Root checked={on} onCheckedChange={onChange}>
          <Flip.Thumb />
        </Flip.Root>
      </label>
    </Tip>
  );
}

/** A thin bar with a number. `zero` marks where nothing is lost and nothing gained. */
export function Meter({
  name,
  value,
  text,
  tone = "",
  zero,
  title,
}: {
  name: string;
  value: number;
  text: string;
  tone?: string;
  zero?: number;
  title: string;
}) {
  const style = { "--v": Math.min(Math.max(value, 0), 1), "--zero": zero ?? -1 } as CSSProperties;
  return (
    <Tip text={title}>
      <div className={`meter ${tone}`} tabIndex={0}>
        <span>{name}</span>
        <b className={zero === undefined ? "" : "mid"} style={style} />
        <span>{text}</span>
      </div>
    </Tip>
  );
}
