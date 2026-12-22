// A number with the way it came.
import { Spark } from "../Spark.tsx";

type Props = {
  row: readonly number[];
  range?: [number, number];
  now: number;
  text: (value: number) => string;
};

export const Went = ({ row, range, now, text }: Props) => (
  <span className="went">
    <Spark row={row} range={range} text={text} />
    <span>{text(now)}</span>
  </span>
);
