const assert = require("node:assert/strict");
const test = require("node:test");

const { buildPaneArgs } = require("../src/open-popup.js");

test("builds a popup command for the active workspace", () => {
    assert.deepEqual(buildPaneArgs("w1"), [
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
        "HERDR_TARGET_WORKSPACE_ID=w1",
        "--focus",
    ]);
});

test("requires workspace context", () => {
    assert.throws(() => buildPaneArgs(undefined), /no active Herdr workspace/);
});
