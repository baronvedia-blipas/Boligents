import pc from "picocolors";

const BOLIGENTS_ART = [
  "██████╗  ██████╗ ██╗     ██╗ ██████╗ ███████╗███╗   ██╗████████╗███████╗",
  "██╔══██╗██╔═══██╗██║     ██║██╔════╝ ██╔════╝████╗  ██║╚══██╔══╝██╔════╝",
  "██████╔╝██║   ██║██║     ██║██║  ███╗█████╗  ██╔██╗ ██║   ██║   ███████╗",
  "██╔══██╗██║   ██║██║     ██║██║   ██║██╔══╝  ██║╚██╗██║   ██║   ╚════██║",
  "██████╔╝╚██████╔╝███████╗██║╚██████╔╝███████╗██║ ╚████║   ██║   ███████║",
  "╚═════╝  ╚═════╝ ╚══════╝╚═╝ ╚═════╝ ╚══════╝╚═╝  ╚═══╝   ╚═╝   ╚══════╝",
] as const;

const TAGLINE = "AI agent orchestration platform with LATAM focus";

export function printPaperclipCliBanner(): void {
  const lines = [
    "",
    ...BOLIGENTS_ART.map((line) => pc.cyan(line)),
    pc.blue("  ───────────────────────────────────────────────────────"),
    pc.bold(pc.white(`  ${TAGLINE}`)),
    "",
  ];

  console.log(lines.join("\n"));
}
