#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

function detectPackageManager(worktree_path) {
    const package_json_path = path.join(worktree_path, "package.json");
    if (!fs.existsSync(package_json_path)) {
        return null;
    }

    const package_json = JSON.parse(fs.readFileSync(package_json_path, "utf8"));
    const declared_manager = package_json.packageManager?.split("@")[0];
    if (["npm", "pnpm", "yarn", "bun"].includes(declared_manager)) {
        return declared_manager;
    }

    const lockfiles = [
        ["pnpm-lock.yaml", "pnpm"],
        ["yarn.lock", "yarn"],
        ["bun.lock", "bun"],
        ["bun.lockb", "bun"],
        ["package-lock.json", "npm"],
        ["npm-shrinkwrap.json", "npm"],
    ];

    for (const [lockfile, manager] of lockfiles) {
        if (fs.existsSync(path.join(worktree_path, lockfile))) {
            return manager;
        }
    }

    return "npm";
}

function parseWorktreeEvent(raw_event) {
    if (!raw_event) {
        throw new Error("HERDR_PLUGIN_EVENT_JSON is missing");
    }

    const event = JSON.parse(raw_event);
    if (event.event !== "worktree_created") {
        throw new Error(`unexpected event: ${event.event ?? "unknown"}`);
    }

    const worktree_path = event.data?.worktree?.path;
    const source_path = event.data?.workspace?.worktree?.repo_root;
    if (!worktree_path || !source_path) {
        throw new Error("worktree event does not contain source and destination paths");
    }

    return { source_path, worktree_path };
}

function copyEnv(source_path, worktree_path) {
    const source_env = path.join(source_path, ".env");
    const target_env = path.join(worktree_path, ".env");

    if (!fs.existsSync(source_env)) {
        console.log(`worktree-seed: no .env found at ${source_env}`);
        return;
    }
    if (fs.existsSync(target_env)) {
        console.log(`worktree-seed: keeping existing ${target_env}`);
        return;
    }

    fs.copyFileSync(source_env, target_env, fs.constants.COPYFILE_EXCL);
    console.log(`worktree-seed: copied ${source_env} to ${target_env}`);
}

function installDependencies(worktree_path) {
    const manager = detectPackageManager(worktree_path);
    if (!manager) {
        console.log("worktree-seed: no package.json found; skipping dependency install");
        return;
    }

    console.log(`worktree-seed: running ${manager} install in ${worktree_path}`);
    const result = spawnSync(manager, ["install"], {
        cwd: worktree_path,
        env: process.env,
        stdio: "inherit",
    });

    if (result.error) {
        throw new Error(`could not run ${manager}: ${result.error.message}`);
    }
    if (result.status !== 0) {
        throw new Error(`${manager} install exited with status ${result.status}`);
    }
}

function main() {
    const { source_path, worktree_path } = parseWorktreeEvent(
        process.env.HERDR_PLUGIN_EVENT_JSON,
    );
    copyEnv(source_path, worktree_path);
    installDependencies(worktree_path);
}

if (require.main === module) {
    try {
        main();
    } catch (error) {
        console.error(`worktree-seed: ${error.message}`);
        process.exitCode = 1;
    }
}

module.exports = {
    copyEnv,
    detectPackageManager,
    parseWorktreeEvent,
};
