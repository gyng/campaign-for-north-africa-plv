// A plain table. Numbers stand to the right, and a column can say what it means.
import type { ReactNode } from "react";
import { Tip } from "../kit.tsx";

export type Column<T> = { name: string; about?: string; number?: boolean; cell: (row: T) => ReactNode };

export function Table<T>({
  rows,
  id,
  columns,
}: {
  rows: T[];
  id: (row: T) => string | number;
  columns: Column<T>[];
}) {
  return (
    <table>
      <thead>
        <tr>
          {columns.map((c) => (
            <th key={c.name} className={c.number ? "n" : ""} scope="col">
              {c.about ? (
                <Tip text={c.about}>
                  <span tabIndex={0}>{c.name}</span>
                </Tip>
              ) : (
                c.name
              )}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={id(row)}>
            {columns.map((c) => (
              <td key={c.name} className={c.number ? "n" : ""}>
                {c.cell(row)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
