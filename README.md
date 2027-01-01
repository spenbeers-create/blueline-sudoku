# Blueline

Party games on your own phones, from anywhere: https://spenbeers-create.github.io/blueline-sudoku/

Someone makes a room, everyone else joins with a code, a link, a QR code or straight from the list of
open rooms, and whoever made the room starts the game. There are no accounts, no ads and no tracking.
It installs on a phone like any other app.

## Games

- **Short Fuse** (2 to 8): type a word with the letters shown before the fuse burns out. Two ways to play: pass
  the fuse around, or everyone types at once and the last one in loses a life. A word of 6 or more letters
  wins a life back, and so does using every letter except J, Q, X and Z. Alone, see how long you last.
- **Lucky Seven** (2 to 8): everyone sits around one deck. Tap it to flip yourself a card, or stay and keep your
  points. Match a number you already have and you bust; seven different numbers is the jackpot. Freeze, Take
  Three and Lifeline cards mix things up. First past 100, 200 or 300.
- **Stop the Press** (2 to 8): a weird but true headline is missing a word. Everyone makes one up, then picks the
  one they believe. The stories are in `js/games/press-data.js`, and `tools/check-facts.js` looks them up.
- **Imposter** (3 to 8): hold the screen to see your word, let go to hide it. One of you only gets a hint, and has
  to bluff through the clues without being caught. Then everyone votes, and an imposter who's caught can still
  steal it by picking the word. Clues are out loud, or typed if you aren't together. With 6 or more players there
  can be two imposters. The words are in `js/games/imposter-data.js`.
- **Measure Up** (2 to 8): two things stand side by side; drag the second one to the size you think it really is.
  No numbers anywhere, it's all by eye. The closest guess scores the most.
- **More or Less** (2 to 8): did more people look this one up on Wikipedia, or fewer? Everyone answers at once, and
  whoever lasts longest wins.
- **Hands Off** (2 to 6): pair up treasures and steal the top set off anyone's stack. Most money past the goal wins.
- **Broadside**: hide your fleet and sink theirs. Two play at a time and the winner stays on.
- **Crazy Eights** (2 to 6): match the suit or the number, eights are wild, empty your hand first. House rules: twos
  make the next player draw, queens skip, aces reverse, and how many cards you draw.
- **Word Duel** (2 to 8): everyone gets the same secret word, and the first to solve it wins. 4 to 7 letters. Alone:
  a word of the day, practice, and words you make and send as a link.
- **Last Drop**, **Four in a Row**, **Checkers** and **Chess**: two play at a time and up to 8 can be in the room. The
  room picks a format: winner stays on (the loser goes to the back of the line), a knockout tournament (the
  loser is out, last one standing wins), or for Four in a Row, free for all with everyone on a bigger board.
- **Sudoku** (2 to 8): race the same puzzle, or play alone: 9×9, 12×12 and 16×16 grids, Classic, Diagonal and Killer,
  six levels, notes, hints that explain themselves, a daily puzzle and stats.

## Ways to play

- **A room**: up to 8 phones, anywhere. Only whoever made the room can start or change the game; if they leave or
  their phone has been gone for 45 seconds, the next person can. "Show in Open rooms" puts it on everyone's main
  screen; turn it off to keep the room private.
- **On a TV**: open Blueline in the TV's web browser, or on a laptop plugged into it, and pick "Play on a TV" in any game.
  The TV shows the code and the game, and the phones are the controllers.
- **One phone**: Lucky Seven, Imposter, Crazy Eights, Last Drop, Four in a Row, Checkers and Chess can be passed around.

"Hurry up" gives someone who's taking forever 30 seconds, and then a sensible move is made for them. If a phone
reloads or the app is closed by accident, opening it again goes straight back to the room.

## How it's put together

Plain HTML, CSS and JavaScript, with no build step. GitHub Pages serves the `main` branch.

| Where | What |
|---|---|
| `js/hub.js` | the main screen, each game's page, your name and piece, Share |
| `js/rooms.js` | making, joining and leaving rooms, the lobby, who can start, the line for two-player games |
| `js/match.js` | running a game on a phone, in a room or on one phone |
| `js/tv.js` | running a game on a TV |
| `js/online.js` | everything that talks to Firebase |
| `js/ui.js`, `js/art.js` | shared pieces of the screen, sounds, and the game covers |
| `js/games/<game>.js` | a game's rules: no screen, no clock, no network |
| `js/games/<game>-view.js` | how it looks, on phones and on the TV |
| `js/menus/<game>-menu.js` | its page, its settings and how a room starts it |
| `js/app.js`, `js/engine.js` | Sudoku, plus settings and sheets |

**Every release:** bump `VERSION` in both `sw.js` and `js/app.js`. Phones install an update by themselves when they're on
the main screen, and ask first in the middle of something. If phones on the old version couldn't play with the new
one, bump `FORMAT` in `js/rooms.js` too: rooms from another version are then kept apart.

## Firebase

Rooms use a free Firebase project (`js/firebase-config.js`). Each phone signs in anonymously. Rooms live under `rooms/`,
and the open rooms list under `lobby/`. The database rules are in `firebase-rules.json`; paste them into
**Realtime Database → Rules** if the project is ever recreated. The `users`, `invites` and `pairs` rules were for linking
two phones, which versions before 3.0 did, and nothing uses them any more.

## Develop

Serve the folder with any web server, for example `python -m http.server 5180`. The tests need only Node:

```
node tools/test-files.js      # everything the page needs is there and saved for offline use
node tools/test-rooms.js      # joining, leaving, starting, the line, the open rooms list
node tools/test-auto.js       # the moves made for people who ran out of time or left
node tools/test-games.js      # Chess (perft), Four in a Row, Crazy Eights, Word Duel basics
node tools/test-engine.js     # Sudoku: every size, style and level (the slow one)
node tools/test-fuse.js       # one for each of the other games:
                              #   press, lucky, imposter, quiz (More or Less, Measure Up), eights,
                              #   words, drop, four, checkers
```

Word lists come from SCOWL via the `wordlist-english` package; `tools/gen-words.js` and `tools/gen-fuse.js` rebuild them.
More or Less uses Wikimedia's pageview numbers (`tools/gen-moreless.py`). `tools/make-icons.js` draws the app icons.
