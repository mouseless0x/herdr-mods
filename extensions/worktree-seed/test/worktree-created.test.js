const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const {
    copyEnv,
    detectPackageManager,
    parseWorktreeEvent,
} = require("../src/worktree-created.js");

function temporaryDirectory() {
    return fs.mkdtempSync(path.join(os.tmpdir(), "worktree-seed-"));
}

test("uses the packageManager field first", () => {
    const directory = temporaryDirectory();
    fs.writeFileSync(
        path.join(directory, "package.json"),
        JSON.stringify({ packageManager: "pnpm@10.0.0" }),
    );
    fs.writeFileSync(path.join(directory, "package-lock.json"), "{}");

    assert.equal(detectPackageManager(directory), "pnpm");
});

test("detects package managers from lockfiles", () => {
    const directory = temporaryDirectory();
    fs.writeFileSync(path.join(directory, "package.json"), "{}");
    fs.writeFileSync(path.join(directory, "bun.lock"), "");

    assert.equal(detectPackageManager(directory), "bun");
});

test("defaults Node projects without a lockfile to npm", () => {
    const directory = temporaryDirectory();
    fs.writeFileSync(path.join(directory, "package.json"), "{}");

    assert.equal(detectPackageManager(directory), "npm");
});

test("copies .env without overwriting an existing target", () => {
    const source = temporaryDirectory();
    const target = temporaryDirectory();
    fs.writeFileSync(path.join(source, ".env"), "TOKEN=source\n");

    copyEnv(source, target);
    assert.equal(fs.readFileSync(path.join(target, ".env"), "utf8"), "TOKEN=source\n");

    fs.writeFileSync(path.join(target, ".env"), "TOKEN=target\n");
    copyEnv(source, target);
    assert.equal(fs.readFileSync(path.join(target, ".env"), "utf8"), "TOKEN=target\n");
});

test("parses a worktree.created event", () => {
    const result = parseWorktreeEvent(JSON.stringify({
        event: "worktree_created",
        data: {
            type: "worktree_created",
            worktree: { path: "/tmp/new-worktree" },
            workspace: {
                worktree: { repo_root: "/tmp/source" },
            },
        },
    }));

    assert.deepEqual(result, {
        source_path: "/tmp/source",
        worktree_path: "/tmp/new-worktree",
    });
});
