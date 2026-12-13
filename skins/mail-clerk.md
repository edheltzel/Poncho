# Skin: Mail Clerk

The worked example. This is section 9 of `DESIGN.md` as Mail Clerk fills it in. Machine-readable values for the graphics generator: [`mail-clerk.json`](mail-clerk.json).

| Item | Value |
| --- | --- |
| Paper and ink, light | `#f3f1ea` and `#121210` |
| Paper and ink, dark | `#0d0d0c` and `#eceadf` |
| Muted | `#6d6a60` light, `#8f8c82` dark |
| Stop | `#b42318` light, `#f97066` dark |
| Accent | `#e94e1b` light, `#ff7043` dark |
| Words | Inter Tight, as `--font-words` |
| Data | JetBrains Mono, as `--font-data` |
| Theme key | `mailclerk-theme` |
| Hero art | An isometric mail sorter drawn from `src/components/landing/iso.tsx` (`Machine.tsx`): mail rains onto a pile, a separate feed sends one letter at a time past a scanner, and three mechanical pushers (Archive, Mark read, Trash) route each letter to its tray. An active lamp and a rule readout show which rule fired. Pause and play button; muted by default. |
| Hero timing | 136 units at 14ms per letter, 5.712s cycle, 308ms eased push, 294ms return (reported by the animation's author, 2026-12-13). |
| Headline device | The last word scrambles into place (`ScrambleWord`). |
| Sound | Paper taps, swipes and stamp knocks (`usePaperSound`). |
| Voice | Short, plain, concrete. Says what the product does and what it cannot do. |

Mail Clerk's art and identity are original and must not be copied from Mailroom. Other projects must not copy Mail Clerk's art either: they take sections 1 to 8 and draw their own.
