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

const cart = loadTsModule("src/lib/cart.ts");
const orderStatus = loadTsModule("src/lib/order-status.ts");
const { SAMPLE_MENU_ITEMS } = loadTsModule("src/data/menu.ts");

test("resolveCartItems uses authoritative catalog prices and drops unavailable/unknown items", () => {
  const activeItem = SAMPLE_MENU_ITEMS.find((i) => i.availability === "available");
  assert.ok(activeItem, "Expected at least one available menu item");

  const catalogWithUnavailable = [
    activeItem,
    { ...activeItem, id: "unavailable-dish", availability: "unavailable", priceInr: 999 },
  ];

  const resolved = cart.resolveCartItems(
    [
      // Even if a client sends extra price fields, resolveCartItems ignores them
      { itemId: activeItem.id, quantity: 2, priceInr: 1 },
      { itemId: "unavailable-dish", quantity: 1 },
      { itemId: "non-existent-id", quantity: 3 },
    ],
    catalogWithUnavailable
  );

  assert.equal(resolved.length, 1);
  assert.equal(resolved[0].item.id, activeItem.id);
  assert.equal(resolved[0].lineTotalInr, activeItem.priceInr * 2);
});

test("calculateCartTotals computes subtotal, clamped discount, delivery fee, and total accurately", () => {
  const item = { ...SAMPLE_MENU_ITEMS[0], priceInr: 300 };
  const resolved = [{ item, quantity: 2, lineTotalInr: 600 }];

  const deliveryTotals = cart.calculateCartTotals(resolved, "delivery", 50, 100);
  assert.equal(deliveryTotals.itemCount, 2);
  assert.equal(deliveryTotals.subtotalInr, 600);
  assert.equal(deliveryTotals.discountInr, 100);
  assert.equal(deliveryTotals.deliveryFeeInr, 50);
  assert.equal(deliveryTotals.totalInr, 550);

  const takeawayTotals = cart.calculateCartTotals(resolved, "takeaway", 50, 9999);
  assert.equal(takeawayTotals.discountInr, 600);
  assert.equal(takeawayTotals.deliveryFeeInr, 0);
  assert.equal(takeawayTotals.totalInr, 0);
});

test("validateServerCartLines rejects invalid quantities, unknown items, and unavailable items", () => {
  const activeItem = SAMPLE_MENU_ITEMS[0];
  const catalog = [
    activeItem,
    { ...activeItem, id: "sold-out-item", availability: "unavailable" },
  ];

  assert.equal(cart.validateServerCartLines([], catalog).valid, false);
  assert.equal(
    cart.validateServerCartLines([{ itemId: activeItem.id, quantity: 0 }], catalog).valid,
    false
  );
  assert.equal(
    cart.validateServerCartLines([{ itemId: activeItem.id, quantity: 99 }], catalog).valid,
    false
  );
  assert.equal(
    cart.validateServerCartLines([{ itemId: "sold-out-item", quantity: 1 }], catalog).valid,
    false
  );
  assert.equal(
    cart.validateServerCartLines([{ itemId: "unknown-item", quantity: 1 }], catalog).valid,
    false
  );

  const ok = cart.validateServerCartLines(
    [{ itemId: activeItem.id, quantity: 2 }],
    catalog
  );
  assert.equal(ok.valid, true);
  assert.equal(ok.items.length, 1);
});

test("validateCheckoutInput enforces mobile format and delivery address when delivery is chosen", () => {
  const invalidDelivery = cart.validateCheckoutInput(
    {
      customerName: "A",
      mobileNumber: "12345",
      deliveryAddress: "Short",
      instructions: "",
    },
    "delivery"
  );
  assert.equal(invalidDelivery.valid, false);
  assert.ok(invalidDelivery.errors.customerName);
  assert.ok(invalidDelivery.errors.mobileNumber);
  assert.ok(invalidDelivery.errors.deliveryAddress);

  const validTakeaway = cart.validateCheckoutInput(
    {
      customerName: "Dilip Kumar",
      mobileNumber: "+91 9876543210",
      deliveryAddress: "",
      instructions: "Less spicy",
    },
    "takeaway"
  );
  assert.equal(validTakeaway.valid, true);
});

test("isValidOrderStatusTransition enforces lifecycle state machine and kitchen_staff bounds", () => {
  // Admin transitions
  assert.equal(
    orderStatus.isValidOrderStatusTransition("pending", "confirmed", "restaurant_admin"),
    true
  );
  assert.equal(
    orderStatus.isValidOrderStatusTransition("pending", "ready", "restaurant_admin"),
    false
  );
  assert.equal(
    orderStatus.isValidOrderStatusTransition("completed", "cancelled", "restaurant_admin"),
    false
  );

  // Kitchen staff strictly restricted to confirmed -> preparing -> ready
  assert.equal(
    orderStatus.isValidOrderStatusTransition("confirmed", "preparing", "kitchen_staff"),
    true
  );
  assert.equal(
    orderStatus.isValidOrderStatusTransition("preparing", "ready", "kitchen_staff"),
    true
  );
  assert.equal(
    orderStatus.isValidOrderStatusTransition("pending", "confirmed", "kitchen_staff"),
    false
  );
  assert.equal(
    orderStatus.isValidOrderStatusTransition("ready", "completed", "kitchen_staff"),
    false
  );
  assert.equal(
    orderStatus.isValidOrderStatusTransition("pending", "cancelled", "kitchen_staff"),
    false
  );

  // Customer has no transitions
  assert.equal(
    orderStatus.isValidOrderStatusTransition("pending", "cancelled", "customer"),
    false
  );
});
