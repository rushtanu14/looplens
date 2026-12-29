import { useState } from "react";
import { challenges, codeFor, simulate } from "./domain";
import StepCoach from "./StepCoach";

const exercises = [
  ["Sum from zero", challenges[0].config],
  ["Count down", challenges[1].alternative],
  ["Skip by two", challenges[2].alternative],
] as const;

export default function Practice() {
  const [index, select] = useState(0);
  const [cursor, move] = useState(0);
  const config = exercises[index][1];
  const { steps, total } = simulate(config);
  const row = steps[cursor];
  return <main className="practice">
    <b>PROGRAMMING FOR BEGINNERS</b>
    <h1>StepCoach</h1>
    <p>Got the wrong output? Find the step that tripped you up. Predict both values after one pass through the loop.</p>
    <label>Exercise <select value={index} onChange={e => {
      select(Number(e.target.value));
      move(0);
    }}>{exercises.map(([name], i) => <option key={name} value={i}>{name}</option>)}</select></label>
    <pre>{codeFor(config)}</pre>
    <div role="status">{cursor} of {steps.length} steps solved</div>
    {row ? <StepCoach key={index + "-" + cursor} row={row} config={config}
      advance={() => move(cursor + 1)} /> :
      <p>Loop complete. Final total = {total}. The condition is false at i = {steps[steps.length - 1].next}.</p>}
    <button onClick={() => move(0)}>Start over</button>
    <p><a href="./stepcoach.mp4">Watch demo</a> · Built on <a href="./">LoopLens</a> · <a href="./brief.html">Business brief</a></p>
  </main>;
}
