import {
  getCpuInfo,
  getMemoryInfo,
  getDiskInfo,
  getNetworkInfo,
  getSystemInfo,
  getProcessInfo,
} from "./monitor.js";
import {
  displayFullReport,
  displayLiveHeader,
  displayLiveRow,
} from "./display.js";

const args = process.argv.slice(2);

function displayHelp() {
  console.log(`
🖥️  sysmon - System Monitor CLI

Usage:
  sysmon [options]

Options:
  --live, -l       Live monitoring mode (updates every second)
  --interval, -i   Update interval in ms (default: 1000)
  --help, -h       Show this help

Examples:
  sysmon              # One-time full report
  sysmon --live       # Live monitoring
  sysmon -l -i 500    # Live monitoring, 500ms interval
`);
}

if (args.includes("--help") || args.includes("-h")) {
  displayHelp();
  process.exit(0);
}

const isLiveMode = args.includes("--live") || args.includes("-l");

const intervalFlagIndex =
  args.indexOf("--interval") !== -1
    ? args.indexOf("--interval")
    : args.indexOf("-i");

const refreshInterval =
  intervalFlagIndex !== -1
    ? parseInt(args[intervalFlagIndex + 1], 10) || 1000
    : 1000;

async function collectMetrics() {
  const [cpu, disk] = await Promise.all([getCpuInfo(), getDiskInfo()]);
  const memory = getMemoryInfo();
  const network = getNetworkInfo();
  const system = getSystemInfo();
  const processInfo = getProcessInfo();

  return { cpu, memory, disk, network, system, process: processInfo };
}

(async () => {
  if (isLiveMode) {
    displayLiveHeader();

    const tick = async () => {
      const data = await collectMetrics();
      displayLiveRow(data);
    };

    await tick();
    setInterval(tick, refreshInterval);
  } else {
    const data = await collectMetrics();
    displayFullReport(data);
  }
})();
