// The switch at the top of a panel that leaves its work to somebody else. T does the same everywhere.
import { useDesk } from "./desk.ts";
import { Gear, Switch } from "./kit.tsx";

export function Delegate() {
  const { helper } = useDesk();
  if (!helper) return null;
  return (
    <div className="auto">
      <Gear on={helper.on} />
      <Switch
        mark="delegate"
        name={helper.name}
        tip={`${helper.tip} Press T.`}
        keys="T"
        on={helper.on}
        onChange={helper.set}
      />
    </div>
  );
}
