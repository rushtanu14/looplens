# StepCoach

Predict the next two values in a loop. Get a hint about the mistake, retry, and reveal the row when both values check out.

## Everyday Life and Learning

A student expects 15 from a loop that stops before 5. The screen says 10. The hard part is knowing whether they added the wrong number, moved the counter too soon, or included one extra turn.

## New for VentureForge

I built Step Coach so a beginner can practice one iteration at a time. Open [StepCoach](https://rushtanu14.github.io/looplens/?stepcoach). Enter 1 for both fields and press **Check step**. The hint asks you to revisit the addition. Change the total to 0 and keep the next counter at 1. Now the trace advances.

The coach checks each pair against the same simulation that draws the trace. It handles sums, counts and signed steps. Choose a countdown or skip by two for another exercise. No account or uploaded student work is required.

## Prior work and credits

The simulator, its three loops with a general hint for each, final prediction, comparison, receipt export and [105-second LoopLens walkthrough](https://youtu.be/P0cr0Nc_UkM) predate VentureForge. The [StepCoach film](https://rushtanu14.github.io/looplens/stepcoach.mp4) is new. It shows the problem, the coach and who it is for.

I am the solo entrant. I used OpenAI Codex to implement and test the coach and prepare the brief. The film was made with Claude, from the script to the music, and its source is in [video](../video/README.md). The app uses React, TypeScript, Vite, Geist, Radix Icons and SVG. Tests use Vitest, Testing Library and Playwright. GitHub Pages hosts the site.

## Business model

Keep practice free and test whether tutors will pay for reusable exercise sets. The [one-page business brief](https://rushtanu14.github.io/looplens/brief.html) cites the research and lays out the first 90 days.
