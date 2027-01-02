# StepCoach film

`public/stepcoach.mp4`, January 2027: 2 minutes 50 seconds, 1920 × 1080, 30 pictures a second, H.264 with music. The page in it is the real app. A script moves the mouse and types, and every answer comes from the page. Nobody speaks. The captions are in the picture and in [stepcoach.srt](stepcoach.srt). A [description for people who cannot see the film](stepcoach-transcript.md) also gives the words that are drawn in the picture. How to film it again: [video/README.md](../../video/README.md).

# LoopLens media package

All files were recaptured from the redesigned local application on September 26, 2026. No product interface state was composited or fabricated. The recording is silent by design and includes burned English captions; matching subtitle and transcript files are included.

## Deliverables

- `01-start.png`: untouched starting workspace.
- `02-trace.png`: completed five-iteration trace with the observed total.
- `03-comparison.png`: first divergent iteration and both totals.
- `04-corrected.png`: inclusive-bound repair producing six iterations and total 15.
- `05-mobile.png`: full mobile layout capture.
- `looplens-walkthrough.mp4`: 1:45 real-browser walkthrough, 1440 × 1080, H.264, no audio, burned captions.
- `walkthrough.srt`, `walkthrough.ass`, `transcript.md`: English accessibility and editing sources.
- `recording.json`, `media-probe.txt`, `render.log`: capture timing and technical evidence.
- `example-debug-receipt.md`: evidence downloaded during the recorded flow.

Capture tooling used Playwright and FFmpeg locally. Raw browser video is retained under `raw/`; FFmpeg itself is not redistributed in this project. Next Byte does not require a hosted demo video, so this MP4 is an optional submission asset.
