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

const reservations = loadTsModule("src/lib/reservations.ts");

test("generateTimeSlots and formatTimeSlotLabel produce valid IST dining slots", () => {
  const slots = reservations.generateTimeSlots("12:00", "14:00", 30);
  assert.deepEqual(slots, ["12:00", "12:30", "13:00", "13:30"]);
  assert.equal(reservations.formatTimeSlotLabel("19:30"), "7:30 PM");
  assert.equal(reservations.formatTimeSlotLabel("12:00"), "12:00 PM");
});

test("isSlotInPastKolkata uses Asia/Kolkata time consistently", () => {
  // 2026-12-23T14:00:00Z = 2026-12-23 19:30 IST
  const fixedNow = new Date("2026-12-23T14:00:00Z");

  assert.equal(reservations.isSlotInPastKolkata("2026-12-22", "20:00", fixedNow), true);
  assert.equal(reservations.isSlotInPastKolkata("2026-12-23", "19:30", fixedNow), true);
  assert.equal(reservations.isSlotInPastKolkata("2026-12-23", "20:00", fixedNow), false);
  assert.equal(reservations.isSlotInPastKolkata("2026-12-24", "12:00", fixedNow), false);
});

test("validateReservationInput enforces date, IST slot, party size, and Indian mobile", () => {
  const fixedNow = new Date("2026-12-23T10:00:00Z"); // 15:30 IST

  const valid = reservations.validateReservationInput(
    {
      guestName: "Ananya Reddy",
      guestPhone: "+91 9876543210",
      guestEmail: "ananya@example.com",
      reservationDate: "2026-12-23",
      timeSlot: "19:30",
      partySize: 4,
      notes: "Family corner table",
    },
    reservations.DEFAULT_RESERVATION_CONFIG,
    fixedNow
  );
  assert.equal(valid.valid, true);

  const invalidPastAndParty = reservations.validateReservationInput(
    {
      guestName: "A",
      guestPhone: "123",
      guestEmail: "bad-email",
      reservationDate: "2026-12-23",
      timeSlot: "12:00", // already past 15:30 IST
      partySize: 25,
      notes: "",
    },
    reservations.DEFAULT_RESERVATION_CONFIG,
    fixedNow
  );
  assert.equal(invalidPastAndParty.valid, false);
  assert.ok(invalidPastAndParty.errors.guestName);
  assert.ok(invalidPastAndParty.errors.guestPhone);
  assert.ok(invalidPastAndParty.errors.guestEmail);
  assert.ok(invalidPastAndParty.errors.timeSlot);
  assert.ok(invalidPastAndParty.errors.partySize);
});

test("isValidReservationStatusTransition enforces admin, customer, and kitchen_staff bounds", () => {
  assert.equal(
    reservations.isValidReservationStatusTransition("pending", "confirmed", "restaurant_admin"),
    true
  );
  assert.equal(
    reservations.isValidReservationStatusTransition("pending", "rejected", "restaurant_manager"),
    true
  );
  assert.equal(
    reservations.isValidReservationStatusTransition("confirmed", "completed", "restaurant_admin"),
    true
  );
  assert.equal(
    reservations.isValidReservationStatusTransition("rejected", "confirmed", "restaurant_admin"),
    false
  );

  // Customer can cancel own pending/confirmed, but never confirm or complete
  assert.equal(
    reservations.isValidReservationStatusTransition("pending", "cancelled", "customer"),
    true
  );
  assert.equal(
    reservations.isValidReservationStatusTransition("pending", "confirmed", "customer"),
    false
  );

  // Kitchen staff has no reservation transitions
  assert.equal(
    reservations.isValidReservationStatusTransition("pending", "confirmed", "kitchen_staff"),
    false
  );
});
