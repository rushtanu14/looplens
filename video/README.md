# The StepCoach film

`public/stepcoach.mp4` is made by the code in this folder. The page in it is the real app, built from this repository. A script moves the mouse and types, and every answer comes from the page. The stairs, the ball, the big numbers and the frames around the code are only in the film.

## Film it again

You need Google Chrome and [FFmpeg](https://ffmpeg.org).

```sh
npm ci
npm run build                     # the film shows the built app
node video/render.mjs             # the whole film
node video/render.mjs coach       # only one scene, the others stay as they are
node video/render.mjs join        # films nothing, makes the sound, the subtitles and the file again
node video/render.mjs look coach  # a sheet of stills from one scene, in seconds
```

If FFmpeg is not on your path, put it in front: `FFMPEG=/path/to/ffmpeg node video/render.mjs`.

To change a caption, edit its words in `scenes.js` and film that scene again. Each caption is `[from, to, 'words', 'place']`, in seconds from the start of its scene. The recorder says so when a caption is too short to read.

## What is where

| File | What it does |
|---|---|
| `scenes.js` | The six scenes: captions, camera, what is typed |
| `stairs.js` | The loop as a staircase, step by step |
| `machine.js` | The camera: a small path tracer for cubes, balls and a floor |
| `kit.js`, `film.css` | Captions, the real page in its frame, the mouse |
| `song.js`, `music.js` | The music and the sounds, made from code |
| `render.mjs` | Films everything, makes the sound and the subtitles |

## How to read the picture

Each step of the loop is a stair, and its height is the number that is added: 0, 1, 2, 3 and 4 cubes, ten in all. Lime cubes are right. Dashed lines are only assumed. Coral is wrong.

Two different slips give the same wrong answer, 15. One step too many adds 5. Raising `i` before adding makes each of the five steps one too high, which is also 5. So the answer cannot show where the slip was. The steps can. StepCoach catches the second slip. About the first one it does not ask yet: it only says at the end why the loop stops.

## Where the numbers come from

- 556 students, twelve questions on loops, 127 with four or fewer right: [Lister and others, 2004](https://cseweb.ucsd.edu/~bsimon/pubs/abstracts/iticse2004wg.html), "A Multi-National Study of Reading and Tracing Skills in Novice Programmers". 941 students took part. The 556 are those who were given all twelve questions, and more than half of them come from one institution.
- In one question, many students read `<` as if it were `<=`: section 3.2 of the same paper, question 8.
- A debugger helped some students, others still missed their mistake: [Hassan and Zilles, 2022](https://zilles.web.engr.illinois.edu/papers/hassan_tracing_sigcse_2022.pdf), sections 4.2 and 5.1. A small study with 31 interviews, 10 of them analyzed.
- Neither study is about StepCoach. Nobody has measured yet whether StepCoach helps.

The film and its code were made with Claude.
