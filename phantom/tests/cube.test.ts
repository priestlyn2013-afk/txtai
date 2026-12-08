import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import vm from "node:vm";
const publicDir = join(process.cwd(), "public"),
  messages: any[] = [];
const sandbox = vm.createContext({
  self: { postMessage: (message: any) => messages.push(message) },
});
sandbox.importScripts = (...paths: string[]) => {
  for (const p of paths)
    vm.runInContext(readFileSync(join(publicDir, p), "utf8"), sandbox);
};
vm.runInContext(
  readFileSync(join(publicDir, "cube-worker.js"), "utf8"),
  sandbox,
);
function run(state: string, action = "solve") {
  messages.length = 0;
  sandbox.self.onmessage({ data: { id: 1, state, action } });
  return messages[messages.length - 1];
}
const solved = "UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB";
test("local cube solver recognizes solved states and labels a real generated example", () => {
  const result = run(solved);
  assert.equal(result.solved, true);
  assert.equal(result.verified, true);
  assert.equal(result.moves.length, 0);
  const example = run("", "example");
  assert.equal(example.example, true);
  assert.equal(example.state.length, 54);
  assert.notEqual(example.state, solved);
});
test("local worker produces verified solving sequences for real legal scrambles", () => {
  for (const algorithm of [
    "R U R' U' F2 D L2 B U2",
    "F R U R' U' F' L2 D2 B' R2",
    "U2 F2 R' L D B2 U' R D2 F L'",
  ]) {
    const cube = new sandbox.Cube().move(algorithm),
      result = run(cube.asString());
    assert.equal(result.error, undefined);
    assert.equal(result.verified, true);
    assert.ok(result.moves.length > 0);
    assert.equal(result.states[result.states.length - 1], solved);
    assert.equal(cube.clone().move(result.algorithm).isSolved(), true);
  }
});
test("cube validation rejects missing stickers, impossible twists, flips, parity and centers", () => {
  assert.match(run("?".repeat(54)).error, /Fill every sticker/);
  const corner = new sandbox.Cube();
  corner.co[0] = 1;
  assert.match(run(corner.asString()).error, /not a legal/);
  const edge = new sandbox.Cube();
  edge.eo[0] = 1;
  assert.match(run(edge.asString()).error, /not a legal/);
  const parity = new sandbox.Cube();
  [parity.ep[0], parity.ep[1]] = [parity.ep[1], parity.ep[0]];
  assert.match(run(parity.asString()).error, /not a legal/);
  assert.ok(run(solved.replace("U", "R")).error);
});
