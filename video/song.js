// The music. One hundred beats a minute, and every scene begins on a whole bar.
const BEAT = 0.6
const CHORDS = {
  C: ['C2', ['C3', 'G3', 'E4']],
  Am: ['A2', ['A2', 'E3', 'C4']],
  F: ['F2', ['F2', 'C3', 'A3']],
  G: ['G2', ['G2', 'D3', 'B3']],
  Dm: ['D2', ['D3', 'A3', 'F4']],
  Em: ['E2', ['E3', 'B3', 'G4']],
}

export function SONG({ starts, wood, piano, pad, bass, kick, brush, warmth }) {
  const at = (scene, beat) => starts[scene] + beat * BEAT
  const tone = warmth.frequency
  tone.setValueAtTime(320, 0)
  /** The sound opens or closes, like a door to the next room. */
  const open = (when, hertz, seconds = 1.5) => tone.setTargetAtTime(hertz, when, seconds / 3)

  /** Plays a row of chords. Each is [name, beats]. `drive` from 0, only the chord, to 1, with everything. */
  const play = (scene, beat, row, drive, loud = 1) => {
    for (const [name, beats] of row) {
      const [low, notes] = CHORDS[name]
      const from = at(scene, beat)
      pad(from, beats * BEAT, notes, loud)
      if (drive > 0) {
        bass(from, low, BEAT * 1.6, 0.8 * loud)
        if (beats > 2) bass(at(scene, beat + 2.5), low, BEAT * 1.1, 0.55 * loud)
        // A chord that is broken up, from the bottom to the top and back.
        for (let n = 0; n < beats * 2; n++) piano(at(scene, beat + n / 2), notes[[0, 1, 2, 1][n % 4]], BEAT * 1.3, (n ? 0.3 : 0.42) * loud)
      }
      if (drive > 0.5)
        for (let n = 0; n < beats; n++) {
          if (n % 2 === 0) kick(at(scene, beat + n), 0.75 * loud)
          else brush(at(scene, beat + n), 0.05 * loud, 2600, 0.045, -0.1)
          brush(at(scene, beat + n + 0.5), 0.022 * loud, 6500, 0.02, 0.25)
        }
      beat += beats
    }
  }

  // Nothing but the steps, and then the dark.
  pad(at('fall', 6.2), 5.2, ['A2', 'E3'], 0.9)

  // A sentence, and the code that says the same. Only chords.
  open(at('count', 0), 900, 3)
  play('count', 0, [['C', 4], ['F', 4], ['C', 4], ['F', 2]], 0, 0.7)
  play('count', 14, [['Dm', 4], ['G', 3]], 0, 0.8) // fifteen, and ten
  play('count', 21, [['Am', 4], ['C', 4]], 0.5, 0.9) // the first steps are slow: on 25, 27 and 29
  play('count', 29, [['F', 2], ['C', 4], ['G', 3]], 1, 0.9)
  play('count', 38, [['Dm', 4], ['Dm', 2]], 0.5, 0.8) // one step too many
  play('count', 44, [['Am', 4], ['Am', 3]], 0.5, 0.8) // every step too high
  open(at('count', 50), 420, 1)
  play('count', 51, [['Dm', 9]], 0, 0.9)

  // The page opens.
  open(at('coach', 0), 1500, 1)
  play('coach', 0, [['C', 4], ['G', 4], ['Am', 4], ['F', 4], ['G', 3]], 1)
  // The wrong number: the music holds its breath while the hint is read.
  open(at('coach', 18.6), 500, 0.6)
  pad(at('coach', 18.7), 6.6, ['D3', 'A3'], 0.9)
  open(at('coach', 29), 1000, 2)
  play('coach', 30, [['Am', 4], ['Dm', 4]], 0, 0.9) // every step too high, once more
  play('coach', 38, [['F', 4], ['G', 3]], 0.5, 0.8)
  open(at('coach', 44), 1300, 1)
  // A new chord for each step that is solved.
  play('coach', 45, [['C', 5], ['G', 4]], 1)
  play('coach', 54, [['Dm', 4], ['Dm', 4], ['G', 3]], 0.5, 0.7) // one number is off
  play('coach', 65, [['Am', 4], ['C', 4], ['F', 4], ['C', 4]], 1)
  play('coach', 81, [['Am', 4], ['F', 4], ['G', 3]], 1, 0.9) // two more exercises

  // The studies: no beat, only a low chord under the falling balls.
  open(at('field', 0), 650, 1.5)
  play('field', 0, [['Am', 8], ['F', 8], ['Dm', 9], ['Am', 7], ['Em', 4]], 0, 1.1)
  for (const [beat, note] of [[0, 'A3'], [2, 'E4'], [4, 'C4'], [6, 'E4'], [16, 'D4'], [18, 'A3'], [20, 'F4'], [25, 'E4'], [27, 'C4'], [29, 'A3'], [32, 'B3']]) piano(at('field', beat), note, 2.4, 0.5)

  // The plan, at walking pace.
  open(at('plan', 0), 1100, 1.5)
  play('plan', 0, [['C', 4], ['Am', 3], ['F', 4], ['G', 4], ['F', 4], ['G', 2]], 0.5, 0.95)
  pad(at('plan', 21), 4.6, ['A2', 'E3', 'C4'], 0.8)
  for (const [beat, note] of [[22, 'A3'], [23, 'A3'], [24, 'E4']]) piano(at('plan', beat), note, 1.6, 0.5) // two zeros and a question
  play('plan', 29, [['C', 4], ['F', 7], ['Am', 7], ['F', 4], ['G', 5]], 0.5, 0.9)

  // The stairs again. This time the last note is at home.
  open(at('end', 0), 1600, 1)
  play('end', 1, [['C', 4], ['F', 5], ['Am', 4], ['G', 3]], 1, 0.9)
  play('end', 17, [['F', 2]], 0.5, 0.9)
  pad(at('end', 19), 4, ['C3', 'G3', 'E4'], 1.2)
  bass(at('end', 19), 'C2', 2.6, 0.9)
  for (const [n, note] of ['C3', 'G3', 'E4', 'G4'].entries()) piano(at('end', 19) + n * 0.06, note, 3.2, 0.6)
  wood(at('end', 19), 'C5', 1, 2, 1.8) // the sixth note
}
