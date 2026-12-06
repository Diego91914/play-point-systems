# On My List

A phone-powered family table game where one player creates the survey board.

## Round
1. One player is the Spotlight Player.
2. The app asks a list question about that player.
3. The Spotlight Player privately enters the required 5–10 answers in ranked order.
4. Each board is worth 55 points. Higher-ranked answers are worth more.
5. Everyone else is randomized into a guessing order.
6. On their turn a guesser says one answer aloud.
7. If wrong, the Spotlight Player taps MISS. Three misses eliminates that guesser for this board only.
8. If correct, the Spotlight Player taps the matching hidden answer directly. It reveals for everyone and its rank points go to the active guesser.
9. Play continues until all answers are found or every guesser has three misses.
10. Any unrevealed answers are shown, then the Spotlight Player rotates.

Each player takes the Spotlight twice. Highest individual score wins.

## Control model
- The current guesser says one guess aloud.
- The Spotlight Player privately ranks the board and taps a matching tile or MISS.
- Server: validates turns, scores, misses, eliminations, reveals, rotation, and final standings.
