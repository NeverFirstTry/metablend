// Runs once when a server starts, before it answers a request (Next.js instrumentation). Its one job is the
// load test's guard (lib/outside-guard.js): nothing happens unless LOAD_TEST_GUARD=on, and never on the
// production deployment.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'edge') return
  const { installOutsideGuard } = await import('./lib/outside-guard.js')
  installOutsideGuard()
}
