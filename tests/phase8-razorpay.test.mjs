import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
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

const {
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} = loadTsModule("src/lib/razorpay.ts");
const { formatPaymentMethod } = loadTsModule("src/lib/order-status.ts");

test("verifyRazorpayPaymentSignature accepts valid HMAC-SHA256 signature and rejects tampered inputs", () => {
  const keySecret = "rzp_test_secret_12345";
  const razorpayOrderId = "order_Q123456789";
  const razorpayPaymentId = "pay_Q987654321";

  const validSig = crypto
    .createHmac("sha256", keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");

  assert.equal(
    verifyRazorpayPaymentSignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature: validSig,
      keySecret,
    }),
    true
  );

  // Tampered order ID
  assert.equal(
    verifyRazorpayPaymentSignature({
      razorpayOrderId: "order_TAMPERED",
      razorpayPaymentId,
      razorpaySignature: validSig,
      keySecret,
    }),
    false
  );

  // Invalid signature length or value
  assert.equal(
    verifyRazorpayPaymentSignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature: "invalid_sig",
      keySecret,
    }),
    false
  );
});

test("verifyRazorpayWebhookSignature validates raw body HMAC-SHA256 and rejects tampered payloads", () => {
  const webhookSecret = "whsec_test_98765";
  const rawBody = JSON.stringify({
    event: "payment.captured",
    payload: { payment: { entity: { id: "pay_1", amount: 50000 } } },
  });

  const sig = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  assert.equal(
    verifyRazorpayWebhookSignature({
      rawBody,
      signature: sig,
      webhookSecret,
    }),
    true
  );

  const tamperedBody = JSON.stringify({
    event: "payment.captured",
    payload: { payment: { entity: { id: "pay_1", amount: 100 } } },
  });

  assert.equal(
    verifyRazorpayWebhookSignature({
      rawBody: tamperedBody,
      signature: sig,
      webhookSecret,
    }),
    false
  );
});

test("formatPaymentMethod returns readable labels for Razorpay and COD methods", () => {
  assert.equal(formatPaymentMethod("upi"), "UPI");
  assert.equal(formatPaymentMethod("card"), "Debit / Credit Card");
  assert.equal(formatPaymentMethod("netbanking"), "Net Banking");
  assert.equal(formatPaymentMethod("cod"), "Cash on Delivery / Counter");
});
