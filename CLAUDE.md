# Eval Block

Next.js app for judging a state against an Eval's checks. See README.md for concepts and layout.

## Agent skills

The Vercel agent skills are installed in `.claude/skills` (source and versions in `skills-lock.json`). Load the matching skill before the work it covers:

- **vercel-react-best-practices**: when writing, reviewing or refactoring React components, pages or server actions.
- **vercel-composition-patterns**: when designing or refactoring component APIs (props, composition, context).
- **building-components**: when building a new UI component, especially for accessibility and design tokens.
- **web-design-guidelines**: when reviewing UI or auditing accessibility and UX, and before calling UI work done.

`vercel-react-native-skills` is installed but does not apply; this is a web app.
