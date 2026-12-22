// A graph as small as a word: how one number has gone lately. The number itself stands next to it.
const [W, H] = [56, 18];

type Props = {
  row: readonly number[];
  /** The same scale for all rows of a table. Without it, from nothing to the most there was. */
  range?: [low: number, high: number];
  text: (value: number) => string;
};

export function Spark({ row, range, text }: Props) {
  if (row.length < 2) return <span className="spark" />;
  const [low, high] = range ?? [0, Math.max(...row, 1)];
  const x = (i: number) => 2 + (i / (row.length - 1)) * (W - 6);
  const y = (v: number) => H - 3 - ((Math.min(Math.max(v, low), high) - low) / (high - low || 1)) * (H - 6);
  const last = row[row.length - 1];
  return (
    <svg
      className="spark"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`From ${text(row[0])} to ${text(last)}`}
    >
      <title>{`From ${text(row[0])} to ${text(last)}`}</title>
      {low < 0 && <line x1={0} x2={W} y1={y(0)} y2={y(0)} />}
      <polyline points={row.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")} />
      <circle cx={x(row.length - 1)} cy={y(last)} r={2.2} />
    </svg>
  );
}
