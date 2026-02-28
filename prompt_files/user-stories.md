## Player Accounts & Identity

1. As a player, I want to create an optional account so that I can track my ELO rating and match history.
2. As a player, I want to play as a guest so that I can try the game without committing to an account.
3. As a registered player, I want to log in securely so that my progress and rating are preserved across sessions.
4. As a player, I want to view my profile so that I can see my ELO, win/loss record, and recent games.

## Core Multiplayer Gameplay (Real-Time)

5. As a player, I want to join a real-time multiplayer match so that I can compete against other hockey fans.
6. As a player, I want to take turns naming a valid teammate of the most recently named player so that I can stay in the game.
7. As a player, I want unlimited guesses within my turn timer so that I can correct mistakes without being instantly eliminated.
8. As a player, I want to see whose turn it is so that I can follow the flow of the game.
9. As a player, I want to see the chain of previously named players so that I can reason about valid connections.
10. As a player, I want to lose the game if my timer expires so that matches end decisively.
11. As a player, I want the game to immediately validate whether a named player is a valid teammate so that there is no ambiguity or cheating.

## Powerups & Strategic Play

12. As a player, I want to select my powerups before a match so that I can plan my strategy.
13. As a player, I want to use my powerups to help me win the match, however they may be used.
14. As a player, I want powerups to be consumable so that matches remain balanced and competitive.
15. As a player, I want clear feedback when a powerup is used so that I understand its effect on the game state.
16. As a player, I want to be able to see when my opponent(s) use powerups so I can keep track of their progress.

## Lobbies, Friends & Social Features

17. As a player, I want to create a private lobby so that I can play only with invited friends.
18. As a player, I want to join a public lobby so that I can quickly find a match.
19. As a player, I want to invite friends to a lobby so that we can play together.
20. As a player, I want to invite friends to spectate a match so that they can watch high-skill games and learn strategies.
21. As a player, I want to maintain a friends list so that I can easily create matches with them.
22. As a spectator, I want to see the full connection chain so that I understand how players are linked.
23. As a player, I want to be able to communicate with other players in my lobby.
24. As a player, I want to be able to send messages to my friends and be able to view our chat history. 

## Ranking, ELO & Competitive Integrity

25. As a competitive player, I want to have an ELO rating so that my skill level is quantified.
26. As a player, I want my ELO to increase or decrease based on match outcomes so that rankings feel fair.
27. As a player, I want to see the ELO of other players in my match so that I understand the competition.
28. As a player, I want matchmaking to consider ELO so that games are competitive and fun.
29. As a player, I want to view a leaderboard so that I can see how I rank against others.

## Single-Player Puzzle Mode

30. As a solo player, I want to connect two NHL players using the fewest teammate connections possible so that I can challenge my hockey knowledge.
31. As a solo player, I want to see the number of steps in my solution so that I can optimize my performance.
32. As a solo player, I want the game to validate each step of my connection so that I know my solution is correct.
33. As a solo player, I want to see the full connection path at the end so that I can learn new player relationships.
34. As a solo player, I want to see an optimal solution to the solo game so I can validate its correctness.

## NHL Data & Graph Accuracy

35. As a player, I want all connections to be based on real NHL games so that the game is accurate and trustworthy.
36. As a player, I want connections to include team, season, and game type so that the logic is transparent.
37. As a developer, I want player relationships stored as a graph so that connections can be validated efficiently.
38. As a player, I want the data to be updated daily so that recent trades and games are reflected in gameplay.
39. As a player, I want the game to explain why a connection is valid so that disputes are avoided.

## Real-Time Infrastructure & Scalability

40. As a player, I want matches to update in real time so that gameplay feels responsive.
41. As a player, I want the system to handle many concurrent matches so that matchmaking is fast.
42. As a developer, I want WebSocket-based communication so that turns and timers stay synchronized.
43. As a developer, I want game state to be authoritative on the server so that cheating is prevented.

## Edge Cases, Errors & Abuse Prevention

44. As a player, I want clear error messages when I submit an invalid player so that I can correct myself quickly.
45. As a player, I want protection against duplicate player submissions so that the game remains fair.
46. As a player, I want disconnected players to be handled gracefully so that matches don't break.
