import { useState } from "react";
import type { Config, Step } from "./domain";

export default function StepCoach({ row, config, advance }: {
  row: Step;
  config: Config;
  advance: () => void;
}) {
  const [hint, setHint] = useState("");
  return (
    <form className="coach" onInput={() => setHint("")} onSubmit={event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const values = ["total", "next"].map(name => String(data.get(name)).trim());
      if (!values.every(value => /^[+-]?\d+$/.test(value))) {
        setHint("Enter two whole numbers. Negative values are OK.");
      } else if (Number(values[0]) !== row.after) {
        setHint(config.operation === "sum"
          ? "Add the current i to the old total before changing i."
          : "Count one visit. Add 1 to the old total regardless of i.");
      } else if (Number(values[1]) !== row.next) {
        setHint("Total is right. Add the signed step to the current i.");
      } else {
        advance();
      }
    }}>
      <strong>Try iteration {row.iteration} · i = {row.i}, total = {row.before}</strong>
      <div>
        <label>New total<input name="total" autoComplete="off" /></label>
        <label>Next i<input name="next" autoComplete="off" /></label>
        <button type="submit">Check step</button>
      </div>
      <span role="status">{hint}</span>
    </form>
  );
}
