# Shinka AI safety net

- Run the complete suite with `npm test`.
- The baseline test compares the current engine with commit `81e340f`.
- Never edit `approved-changes.json` without the architect's approval.
- The known-flaws tests must be inverted together with each corresponding fix.
- All fixture records are synthetic and contain no personal or production data.
- Tests load the classic-script engine in an isolated Node VM with a frozen clock.
