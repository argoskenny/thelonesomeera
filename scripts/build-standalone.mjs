import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const allowSkip = process.argv.includes("--allow-skip");

function handleMissing(message) {
  if (allowSkip) {
    console.warn(`${message}; skipped because --allow-skip was provided`);
    return;
  }

  console.error(`${message}; refusing to preserve potentially stale output`);
  console.error("Use --allow-skip only for an intentional partial local checkout.");
  process.exit(1);
}

const tasks = [
  {
    name: "trash-dash",
    checkPath: "showcase/trash-dash/package.json",
    command: ["npm", "run", "build:trash-dash"],
  },
  {
    name: "qingtian-lane",
    checkPath: "showcase/qingtian-lane/package.json",
    command: ["npm", "run", "build:qingtian-lane"],
  },
  {
    name: "taiwan-demolition",
    checkPath: "showcase/taiwan-demolition/package.json",
    command: ["npm", "run", "build:taiwan-demolition"],
  },
  {
    name: "magpie-guard",
    checkPath: "showcase/magpie-guard/package.json",
    command: ["npm", "run", "build:magpie-guard"],
  },
  {
    name: "steamrunner",
    checkPath: "showcase/steamrunner/package.json",
    command: ["npm", "run", "build:steamrunner"],
  },
  {
    name: "monsoon-run",
    checkPath: "showcase/monsoon-run/package.json",
    command: ["npm", "run", "build:monsoon-run"],
  },
  {
    name: "taipei-titans",
    checkPath: "showcase/taipei-titans/package.json",
    command: ["npm", "run", "build:taipei-titans"],
  },
  {
    name: "neon-deity",
    checkPath: "showcase/neon-deity/package.json",
    command: ["npm", "run", "build:neon-deity"],
  },
  {
    name: "weight-of-silence",
    checkPath: "showcase/weight-of-silence/package.json",
    command: ["npm", "run", "build:weight-of-silence"],
  },
  {
    name: "iron-pour",
    checkPath: "showcase/iron-pour/package.json",
    command: ["npm", "run", "build:iron-pour"],
  },
  {
    name: "mistwood",
    checkPath: "showcase/mistwood/package.json",
    command: ["npm", "run", "build:mistwood"],
  },
  {
    name: "ashfall",
    checkPath: "showcase/ashfall/package.json",
    command: ["npm", "run", "build:ashfall"],
  },
  {
    name: "hell-rider-3",
    checkPath: "showcase/hell-rider-3/package.json",
    command: ["npm", "run", "build:hell-rider-3"],
  },
  {
    name: "hell-rider-2",
    checkPath: "showcase/hell-rider-2/package.json",
    command: ["npm", "run", "build:hell-rider-2"],
  },
  {
    name: "hell-rider-taipei",
    checkPath: "showcase/hell-rider-taipei/package.json",
    command: ["npm", "run", "build:hell-rider-taipei"],
  },
  {
    name: "rongan-after-rain",
    checkPath: "showcase/rongan-after-rain/package.json",
    command: ["npm", "run", "build:rongan-after-rain"],
  },
  {
    name: "course-of-empire",
    checkPath: "showcase/course-of-empire/package.json",
    command: ["npm", "run", "build:course-of-empire"],
  },
  { name: "suprise-demo", checkPath: "showcase/suprise-demo/package.json", command: ["npm", "--prefix", "showcase/suprise-demo", "run", "build"] },
  {
    name: "easylog",
    checkPath: "showcase/easylog/package.json",
    command: ["npm", "run", "build:easylog"],
  },
  {
    name: "androidtest",
    checkPath: "showcase/androidtest/package.json",
    command: ["npm", "run", "build:androidtest"],
  },
  {
    name: "cod2",
    checkPath: "showcase/cod2/package.json",
    command: ["npm", "run", "build:cod2"],
  },
  {
    name: "rooms",
    checkPath: "showcase/room/package.json",
    command: ["npm", "run", "build:rooms"],
  },
  {
    name: "untamed",
    checkPath: "showcase/untamed/package.json",
    command: ["npm", "run", "build:untamed"],
  },
  {
    name: "pulsesync",
    checkPath: "showcase/pulsesync/package.json",
    command: ["npm", "run", "build:pulsesync"],
  },
  {
    name: "colorful_kart",
    checkPath: "showcase/colorful_kart/package.json",
    command: ["npm", "run", "build:colorful_kart"],
  },
  {
    name: "mini_fantasy",
    checkPath: "showcase/mini_fantasy/package.json",
    command: ["npm", "run", "build:mini_fantasy"],
  },
  {
    name: "taiwan_night_market",
    checkPath: "showcase/taiwan_night_market/package.json",
    command: ["npm", "run", "build:taiwan_night_market"],
  },
];

// Never mix a release with old bundles or removed demo directories.
if (!allowSkip) {
  fs.rmSync(path.join(rootDir, ".showcase-built"), { force: true });
  fs.rmSync(path.join(rootDir, "public/showcase"), { recursive: true, force: true });
}

for (const task of tasks) {
  const checkPath = path.join(rootDir, task.checkPath);

  if (!fs.existsSync(checkPath)) {
    handleMissing(`[build:standalone] missing ${task.name}: ${task.checkPath}`);
    continue;
  }

  console.log(`[build:standalone] running ${task.command.join(" ")}`);
  const result = spawnSync(task.command[0], task.command.slice(1), {
    cwd: rootDir,
    stdio: "inherit",
    shell: false,
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

const syncArgs = ["run", "sync:static"];
if (allowSkip) {
  syncArgs.push("--", "--allow-skip");
}

if (!allowSkip) syncArgs.push("--");
syncArgs.push("--include-built");

const syncResult = spawnSync("npm", syncArgs, {
  cwd: rootDir,
  stdio: "inherit",
  shell: false,
});

if (syncResult.status !== 0) {
  process.exit(syncResult.status ?? 1);
}
