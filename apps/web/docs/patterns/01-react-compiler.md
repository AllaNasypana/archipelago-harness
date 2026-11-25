# 1. React Compiler

`reactCompiler: true` is enabled in `next.config.ts` (`babel-plugin-react-compiler`) —
[ADR-003](../../../../docs/adr/ADR-003-react-compiler.md).

- Do not add `useMemo`, `useCallback` or `React.memo` for render performance; the compiler
  memoizes automatically.
- Follow the Rules of React: pure render, no mutation of props/state, hooks only at the top level.
  Code that breaks them is skipped by the compiler silently.
- `"use no memo"` only as a temporary opt-out for a proven compiler issue, with a comment linking
  the issue.
