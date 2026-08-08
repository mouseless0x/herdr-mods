#!/usr/bin/env node

const { spawnSync } = require("node:child_process");

function buildPaneArgs(workspaceId) {
    if (!workspaceId) {
        throw new Error("no active Herdr workspace");
    }

    return [
        "plugin",
        "pane",
        "open",
        "--plugin",
        "mous.pr-finish",
        "--entrypoint",
        "finish",
        "--placement",
        "popup",
        "--env",
        `HERDR_TARGET_WORKSPACE_ID=${workspaceId}`,
        "--focus",
    ];
}

function main() {
    const herdr = process.env.HERDR_BIN_PATH ?? "herdr";
    const args = buildPaneArgs(process.env.HERDR_WORKSPACE_ID);
    const result = spawnSync(herdr, args, {
        encoding: "utf8",
        env: process.env,
        stdio: ["ignore", "pipe", "pipe"],
    });

    process.stdout.write(result.stdout ?? "");
    process.stderr.write(result.stderr ?? "");
    if (result.error) {
        throw result.error;
    }
    if (result.status !== 0) {
        throw new Error(`Herdr exited with status ${result.status}`);
    }
}

if (require.main === module) {
    try {
        main();
    } catch (error) {
        console.error(`pr-finish: ${error.message}`);
        process.exitCode = 1;
    }
}

module.exports = { buildPaneArgs };
