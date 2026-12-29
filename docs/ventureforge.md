# LoopLens — Step Coach

Predict the next two values in a loop. Get a hint about the mistake, retry, and reveal the row when both values check out.

## Everyday Life and Learning

A student expects 15 from a loop that stops before 5. The screen says 10. The hard part is knowing whether they added the wrong number, moved the counter too soon, or included one extra turn.

## New for VentureForge

I built Step Coach so a beginner can practice one iteration at a time. Open [LoopLens](https://rushtanu14.github.io/looplens/) and choose **Trace without prediction**. Enter 1 for both fields and press **Check step**. The hint asks you to revisit the addition. Change the total to 0 and keep the next counter at 1. Now the trace advances.

The coach checks each pair against the same simulation that draws the trace. It handles sums, counts and signed steps. You can still step through freely. No account or uploaded student work is required.

## Prior work and credits

The simulator, final prediction, comparison, receipt export and [105-second walkthrough](https://youtu.be/P0cr0Nc_UkM) predate VentureForge. The video covers the original problem and workflow. Try the new coach in the live app.

I am the solo entrant. I used OpenAI Codex to implement and test the coach and prepare the brief. The app uses React, TypeScript, Vite, Geist, Radix Icons and SVG. Tests use Vitest, Testing Library and Playwright. GitHub Pages hosts the site.

## Business model

Keep practice free and test whether tutors will pay for reusable exercise sets. The [one-page business brief](https://rushtanu14.github.io/looplens/brief.html) cites the research and lays out the first 90 days.
