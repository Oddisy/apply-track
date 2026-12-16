# apply-track
A modern job application tracker built with Next.js, TypeScript and Anythink

## Session regression tests

Run `npm run build` followed by `npm run test:session`. The tests start the
production build on a temporary loopback port and mock Anythink responses.
They require no credentials. Rebuild after changing application code.
