import { exec } from "node:child_process";
import { promisify } from "node:util";
import os from "node:os";

const execAsync = promisify(exec);

export async function getCpuInfo() {
  const cpus = os.cpus();
  const model = cpus[0]?.model ?? "Unknown";
  const cores = cpus.length;
  const speed = cpus[0]?.speed ?? 0;

  let usage = null;
  try {
    usage = await getCpuUsage();
  } catch {
    const [oneMinute, fiveMinutes, fifteenMinutes] = os.loadavg();
    usage = { loadAverage: { oneMinute, fiveMinutes, fifteenMinutes } };
  }

  return { model, cores, speed, usage };
}

async function getCpuUsage() {
  const cpusBefore = os.cpus();
  await new Promise((resolve) => setTimeout(resolve, 100));
  const cpusAfter = os.cpus();

  let totalDelta = 0;
  let idleDelta = 0;

  for (let i = 0; i < cpusBefore.length; i++) {
    const timesBefore = cpusBefore[i].times;
    const timesAfter = cpusAfter[i].times;

    const totalBefore = Object.values(timesBefore).reduce(
      (sum, value) => sum + value,
      0,
    );
    const totalAfter = Object.values(timesAfter).reduce(
      (sum, value) => sum + value,
      0,
    );

    totalDelta += totalAfter - totalBefore;
    idleDelta += timesAfter.idle - timesBefore.idle;
  }

  const percent = ((totalDelta - idleDelta) / totalDelta) * 100;
  return { percent: Math.round(percent * 10) / 10 };
}

export function getMemoryInfo() {
  const total = os.totalmem();
  const free = os.freemem();
  const used = total - free;

  return {
    total,
    free,
    used,
    percent: Math.round((used / total) * 1000) / 10,
  };
}

export async function getDiskInfo() {
  try {
    const { stdout } = await execAsync(
      `df -h / | tail -1 | awk '{print $2,$3,$4,$5}'`,
    );
    const [total, used, free, percent] = stdout.trim().split(/\s+/);
    return { total, used, free, percent: percent.replace("%", "") };
  } catch {
    return null;
  }
}

export function getNetworkInfo() {
  const interfaces = os.networkInterfaces();
  const result = [];
  for (const [name, addresses] of Object.entries(interfaces)) {
    for (const address of addresses) {
      if (address.family === "IPv4" && !address.internal) {
        result.push({ name, ip: address.address, mac: address.mac });
      }
    }
  }
  return result;
}

export function getSystemInfo() {
  return {
    hostname: os.hostname(),
    platform: os.platform(),
    architecture: os.arch(),
    kernelVersion: os.release(),
    uptime: os.uptime(),
    nodeVersion: process.version,
    user: os.userInfo().username,
    homeDirectory: os.homedir(),
  };
}

export function getProcessInfo() {
  return {
    pid: process.pid,
    uptime: process.uptime(),
    memoryUsage: process.memoryUsage(),
    cpuUsage: process.cpuUsage(),
  };
}
