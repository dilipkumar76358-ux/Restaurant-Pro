import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import Module from "node:module";
import ts from "typescript";

const projectRoot = process.cwd();
const moduleCache = new Map();

function loadTsModule(relativePath) {
  const fullPath = path.resolve(projectRoot, relativePath);
  if (moduleCache.has(fullPath)) {
    return moduleCache.get(fullPath).exports;
  }

  const source = fs.readFileSync(fullPath, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
    fileName: fullPath,
  });

  const mod = new Module(fullPath);
  moduleCache.set(fullPath, mod);

  const localRequire = (specifier) => {
    if (specifier.startsWith("@/")) {
      const targetRel = path.join("src", specifier.slice(2));
      for (const ext of [".ts", ".tsx", ".js"]) {
        const candidate = path.resolve(projectRoot, `${targetRel}${ext}`);
        if (fs.existsSync(candidate)) {
          return loadTsModule(path.relative(projectRoot, candidate));
        }
      }
    }
    if (specifier.startsWith(".")) {
      const baseDir = path.dirname(fullPath);
      for (const ext of [".ts", ".tsx", ".js"]) {
        const candidate = path.resolve(baseDir, `${specifier}${ext}`);
        if (fs.existsSync(candidate)) {
          return loadTsModule(path.relative(projectRoot, candidate));
        }
      }
    }
    return Module.createRequire(fullPath)(specifier);
  };

  mod.paths = Module._nodeModulePaths(path.dirname(fullPath));
  const compiledFn = new Function(
    "exports",
    "require",
    "module",
    "__filename",
    "__dirname",
    transpiled.outputText
  );
  compiledFn(mod.exports, localRequire, mod, fullPath, path.dirname(fullPath));
  return mod.exports;
}

const { checkRateLimit } = loadTsModule("src/lib/rate-limit.ts");
const { isValidUuid, slugify } = loadTsModule("src/lib/admin-helpers.ts");
const { normalizeIndianMobile } = loadTsModule("src/lib/cart.ts");

test("isValidUuid accepts standard UUIDs and rejects malformed strings", () => {
  assert.equal(isValidUuid("c2b09d89-ef00-443a-a918-374681310352"), true);
  assert.equal(isValidUuid("not-a-uuid"), false);
  assert.equal(isValidUuid(""), false);
  assert.equal(isValidUuid(null), false);
});

test("slugify normalizes arbitrary text into safe URL slugs", () => {
  assert.equal(slugify("Pista House Kurnool!"), "pista-house-kurnool");
  assert.equal(slugify("  ---Zafrani   Biryani--- "), "zafrani-biryani");
});

test("checkRateLimit enforces max requests per window", () => {
  const key = `test-key-${Date.now()}`;
  const first = checkRateLimit(key, 2, 60_000);
  const second = checkRateLimit(key, 2, 60_000);
  const third = checkRateLimit(key, 2, 60_000);

  assert.equal(first.allowed, true);
  assert.equal(second.allowed, true);
  assert.equal(third.allowed, false);
  assert.ok(third.retryAfterSeconds >= 1);
});

test("normalizeIndianMobile strips +91, 91, 0 prefixes and separators", () => {
  assert.equal(normalizeIndianMobile("+91 98765-43210"), "9876543210");
  assert.equal(normalizeIndianMobile("09876543210"), "9876543210");
  assert.equal(normalizeIndianMobile("919876543210"), "9876543210");
});
