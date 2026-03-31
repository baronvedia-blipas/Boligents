/**
 * Resolve an environment variable with dual-prefix support.
 * Checks BOLIGENTS_<name> first, falls back to PAPERCLIP_<name>.
 */
export function resolveEnv(name: string): string | undefined {
  return process.env[`BOLIGENTS_${name}`] ?? process.env[`PAPERCLIP_${name}`];
}
