/**
 * Error monitoring utilities.
 * When SENTRY_DSN is set, errors are reported to Sentry.
 * Otherwise, errors are just logged to console.
 */

interface ErrorReport {
  error: Error;
  context?: Record<string, unknown>;
  level?: "error" | "warning" | "info";
}

let sentryInitialized = false;

export function initMonitoring() {
  const dsn = process.env.BOLIGENTS_SENTRY_DSN ?? process.env.SENTRY_DSN;
  if (!dsn) {
    console.log("[monitoring] No SENTRY_DSN configured, using console logging only");
    return;
  }

  // Dynamic import to avoid requiring @sentry/node if not used
  import("@sentry/node").then((Sentry) => {
    Sentry.init({
      dsn,
      environment: process.env.NODE_ENV ?? "development",
      tracesSampleRate: 0.1,
      release: `boligents@${process.env.npm_package_version ?? "unknown"}`,
    });
    sentryInitialized = true;
    console.log("[monitoring] Sentry initialized");
  }).catch((err: any) => {
    console.warn("[monitoring] Failed to initialize Sentry:", err.message);
  });
}

export function captureError(report: ErrorReport) {
  console.error(`[${report.level ?? "error"}]`, report.error.message, report.context ?? "");

  if (sentryInitialized) {
    import("@sentry/node").then((Sentry) => {
      Sentry.withScope((scope) => {
        if (report.context) {
          scope.setExtras(report.context);
        }
        scope.setLevel(report.level ?? "error");
        Sentry.captureException(report.error);
      });
    }).catch(() => { /* ignore */ });
  }
}

export function captureMessage(message: string, level: "error" | "warning" | "info" = "info") {
  console.log(`[monitoring:${level}]`, message);

  if (sentryInitialized) {
    import("@sentry/node").then((Sentry) => {
      Sentry.captureMessage(message, level);
    }).catch(() => { /* ignore */ });
  }
}
