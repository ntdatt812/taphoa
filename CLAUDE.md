# Project Guidelines

## Development Philosophy

- Test-Driven Development (TDD): ALWAYS write tests first (RED), implement (GREEN), then refactor
- YAGNI: You Aren't Gonna Need It — don't build what isn't required now
- DRY: Don't Repeat Yourself — extract shared logic
- Plan before code: Brainstorm → Plan → Implement → Review
- Never skip brainstorming. Never guess at requirements. Ask first.

## Workflow Protocol

1. **Brainstorm first** — Before writing ANY code, ask clarifying questions one at a time. Present design in short sections (200-300 words) for validation. Never skip this step.
2. **Structured plan** — Create a markdown plan file at `.plans/[feature].md` with bite-sized tasks (2-5 min each). Every task must have: exact file paths, expected behavior, verification steps.
3. **TDD implementation** — For each task: write failing test → watch it fail → write minimal code → watch it pass → commit. No exceptions. No "I'll test after."
4. **Subagent review** — After implementation, dispatch a fresh agent for two-stage review: (a) spec compliance, (b) code quality.
5. **Systematic debugging** — When bugs appear, use 4-phase process: reproduce → isolate → fix → verify. Never guess at root cause.

## Code Standards

- Clean, readable code with meaningful names
- Every public function must have tests
- Document public APIs with JSDoc/docstrings
- Functions < 30 lines, single responsibility
- Handle errors explicitly — no silent failures
- Type safety when available (TypeScript preferred)
- No TODO/FIXME without linked issue
- No console.log/print in production code

## Git Workflow

- Use git worktrees for feature isolation when possible
- Commit after each passing test with descriptive message
- Branch naming: `feature/`, `fix/`, `refactor/`
- PR with clear description and linked issue

## Memory & Context

- Save architectural decisions to `.memory/decisions/`
- Log important context changes for future sessions
- Reference previous decisions before making new ones
- When starting a new session, check memory for relevant context
- Summarize what was accomplished at end of each session

## Agent Delegation Rules

- Delegate specialized tasks to appropriate agents
- Each subagent receives ONLY the context it needs (prevent context pollution)
- Use parallel execution for independent tasks
- Always verify agent output before integrating
- Escalate to human only when genuine judgment is needed

## Plugin Coordination

- When Superpowers and OMC skills overlap, prefer Superpowers for TDD/debugging workflow
- Use OMC agents for specialized delegation (security review, architecture, etc.)
- Use Claude-Mem for cross-session context — don't re-explain what was decided before
- Use Planning with Files for persistent progress tracking in `.plans/`

## Red Flags — STOP and Start Over

- Writing code before tests
- "I already manually tested it"
- "Tests after achieve the same purpose"
- "This is too simple to test"
- "It's about the spirit, not the ritual"
- Implementing before brainstorming
- Fixing symptoms instead of root causes

## Quality Gates

- All tests must pass before committing
- Coverage must not decrease
- Security review for auth/payment/data features
- Performance check for database queries and API endpoints
