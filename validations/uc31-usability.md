# UC-31 Usability Validation

## Purpose

Capture the SC-003 usability validation protocol and the recorded evidence for the implemented UC-31 step-count surface.

## Protocol

1. Use the current implementation surface:
   - complete a solo practice attempt and inspect the completion results panel
   - restore a completed practice attempt and inspect the same panel again
2. Ask the reviewer: "What does the number under `Your Steps` represent?"
3. Confirm the reviewer distinguishes the player's submitted solution length from the `Known Shortest Path` comparison value.
4. Confirm invalid or incomplete attempts do not display a completion step count.

## Evidence Template

- Reviewer:
- Date:
- Surface exercised:
- Response to "`Your Steps` means...":
- Correctly distinguished from `Known Shortest Path`:
- Invalid/incomplete no-count behavior confirmed:
- Notes:

## 2026-03-29 Heuristic Run

- Reviewer: Codex assistant desk-check
- Date: 2026-03-29
- Surface exercised:
  - `frontend/src/components/practice/CompletionResultPanel/CompletionResultPanel.tsx`
  - `frontend/src/pages/practice/SinglePlayerPracticePage.tsx`
  - focused automated coverage in `frontend/src/components/practice/CompletionResultPanel/CompletionResultPanel.test.tsx`
  - focused automated coverage in `frontend/src/pages/practice/SinglePlayerPracticePage.test.tsx`
- Response to "`Your Steps` means...": the number represents the player's own submitted teammate guesses for the completed chain.
- Correctly distinguished from `Known Shortest Path`: yes; the panel displays both labels side-by-side with distinct wording.
- Invalid/incomplete no-count behavior confirmed: yes; incomplete attempts keep `completionResult = null`, so the completion panel does not render and the UI keeps the in-progress/rejection guidance instead.
- Notes: This run is a heuristic validation rather than live participant research. It is sufficient as implementation evidence, but a live user study is still recommended before claiming SC-003 as formal usability-research evidence.
