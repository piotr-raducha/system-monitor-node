import chalk from "chalk";
import { formatBytes, formatUptime, renderBar } from "./utils.js";

const { bold, cyan, green, yellow, red, white, dim } = chalk;

// ---- Shared helpers ----
function pickColor(percent) {
  if (percent > 80) return red;
  if (percent > 50) return yellow;
  return green;
}

// ---- Full report ----
export function displayFullReport({
  cpu,
  memory,
  disk,
  network,
  system,
  process: processInfo,
}) {
  console.log("");
  console.log(bold.cyan("╔══════════════════════════════════════════╗"));
  console.log(bold.cyan("║          🖥️  SYSTEM MONITOR              ║"));
  console.log(bold.cyan("╚══════════════════════════════════════════╝"));
  console.log("");

  // System section
  console.log(bold.yellow("─── System ───────────────────────────────"));
  console.log(`  Hostname     : ${white(system.hostname)}`);
  console.log(
    `  Platform     : ${white(system.platform)} ${dim(`(${system.architecture})`)}`,
  );
  console.log(`  Kernel       : ${white(system.kernelVersion)}`);
  console.log(`  Node.js      : ${green(system.nodeVersion)}`);
  console.log(`  User         : ${white(system.user)}`);
  console.log(`  Home         : ${dim(system.homeDirectory)}`);
  console.log(`  Uptime       : ${green(formatUptime(system.uptime))}`);
  console.log("");

  // CPU section
  console.log(bold.yellow("─── CPU ──────────────────────────────────"));
  console.log(`  Model        : ${white(cpu.model)}`);
  console.log(`  Cores        : ${white(cpu.cores)} @ ${cpu.speed} MHz`);

  if (cpu.usage?.percent !== undefined) {
    const percent = cpu.usage.percent;
    const color = pickColor(percent);
    console.log(
      `  Usage        : ${color(renderBar(percent, 30))} ${color(`${percent}%`)}`,
    );
  } else if (cpu.usage?.loadAverage) {
    const { oneMinute, fiveMinutes, fifteenMinutes } = cpu.usage.loadAverage;
    console.log(
      `  Load Avg     : ${dim("1m")} ${white(oneMinute.toFixed(2))}  ${dim("5m")} ${white(fiveMinutes.toFixed(2))}  ${dim("15m")} ${white(fifteenMinutes.toFixed(2))}`,
    );
  }
  console.log("");

  // Memory section
  console.log(bold.yellow("─── Memory ───────────────────────────────"));
  const memoryPercent = memory.percent;
  const memoryColor = pickColor(memoryPercent);
  console.log(
    `  Used         : ${yellow(formatBytes(memory.used))} / ${green(formatBytes(memory.total))}`,
  );
  console.log(`  Free         : ${green(formatBytes(memory.free))}`);
  console.log(
    `  Usage        : ${memoryColor(renderBar(memoryPercent, 30))} ${memoryColor(`${memoryPercent}%`)}`,
  );
  console.log("");

  // Disk section (optional — may fail)
  if (disk) {
    console.log(bold.yellow("─── Disk (/) ─────────────────────────────"));
    const diskPercent = parseFloat(disk.percent);
    const diskColor = pickColor(diskPercent);
    console.log(`  Used         : ${yellow(disk.used)} / ${green(disk.total)}`);
    console.log(`  Free         : ${green(disk.free)}`);
    console.log(
      `  Usage        : ${diskColor(renderBar(diskPercent, 30))} ${diskColor(`${diskPercent}%`)}`,
    );
    console.log("");
  }

  // Network section
  console.log(bold.yellow("─── Network ──────────────────────────────"));
  if (network.length === 0) {
    console.log(`  ${dim("No active IPv4 interfaces")}`);
  } else {
    for (const iface of network) {
      console.log(
        `  ${cyan(iface.name.padEnd(8))} ${white(iface.ip)}  ${dim(`(${iface.mac})`)}`,
      );
    }
  }
  console.log("");

  // Process section
  console.log(bold.yellow("─── This Process ─────────────────────────"));
  console.log(`  PID          : ${white(processInfo.pid)}`);
  console.log(`  Uptime       : ${green(formatUptime(processInfo.uptime))}`);

  const heapUsed = formatBytes(processInfo.memoryUsage.heapUsed);
  const rss = formatBytes(processInfo.memoryUsage.rss);
  console.log(`  Heap         : ${yellow(heapUsed)}`);
  console.log(`  RSS          : ${yellow(rss)}`);
  console.log("");
}

// ---- Live mode ----
export function displayLiveHeader() {
  console.clear();
  console.log(bold.cyan("🖥️  LIVE SYSTEM MONITOR  │  Press Ctrl+C to exit"));
  console.log(dim("─".repeat(55)));
}

export function displayLiveRow({ cpu, memory }) {
  const cpuPercent = cpu.usage?.percent ?? 0;
  const cpuColor = pickColor(cpuPercent);

  const memoryPercent = memory.percent;
  const memoryColor = pickColor(memoryPercent);

  const timestamp = new Date().toLocaleTimeString();
  console.log(
    `${dim(timestamp)}  ` +
      `CPU: ${cpuColor(renderBar(cpuPercent, 20))} ${cpuColor(String(cpuPercent).padStart(5))}%  ` +
      `MEM: ${memoryColor(renderBar(memoryPercent, 20))} ${memoryColor(String(memoryPercent).padStart(5))}%  ` +
      `${yellow(formatBytes(memory.used))}`,
  );
}
