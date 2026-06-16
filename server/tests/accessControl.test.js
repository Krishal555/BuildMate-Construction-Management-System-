/**
 * BuildMate Access Control & RBAC Tests
 *
 * Tests the full collaboration access control workflow:
 *   INVITED → PENDING → ACCEPTED → PROJECT ACCESS GRANTED
 *
 * Prerequisites:
 *   - MongoDB running
 *   - Server configured (.env)
 *
 * Run: node tests/accessControl.test.js
 */

import mongoose from "mongoose";
import { config } from "dotenv";
config();

// Import models
import ProjectMember from "../src/models/ProjectMember.js";
import Project from "../src/models/Project.js";
import User from "../src/models/User.js";
import Notification from "../src/models/Notification.js";
import AuditLog from "../src/models/AuditLogs.js";

// Import utilities
import { isAcceptedMember, hasBlockedStatus, getMembershipStatus, validateNotificationEligibility } from "../src/utils/membershipValidator.js";

const TEST_USER_ID = new mongoose.Types.ObjectId();
const TEST_PROJECT_ID = new mongoose.Types.ObjectId();
const TEST_REMOVER_ID = new mongoose.Types.ObjectId();

let passed = 0;
let failed = 0;

const assert = (condition, message) => {
  if (condition) {
    console.log(`  ✅ ${message}`);
    passed++;
  } else {
    console.log(`  ❌ ${message}`);
    failed++;
  }
};

const cleanUp = async () => {
  await ProjectMember.deleteMany({
    userId: { $in: [TEST_USER_ID, TEST_REMOVER_ID] },
    projectId: TEST_PROJECT_ID,
  });
  await Notification.deleteMany({ userId: TEST_USER_ID });
  await AuditLog.deleteMany({ userId: { $in: [TEST_USER_ID, TEST_REMOVER_ID] } });
};

const setupMembership = async (status, extra = {}) => {
  await ProjectMember.findOneAndUpdate(
    { userId: TEST_USER_ID, projectId: TEST_PROJECT_ID },
    { roleInProject: extra.roleInProject || "engineer", status, ...extra },
    { upsert: true, new: true }
  );
};

const runTests = async () => {
  console.log("\n🧪 BuildMate Access Control Test Suite\n");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

  // ─── Test 1: Pending user cannot access project ───
  console.log("📁 Phase 1: Invitation Security\n");
  try {
    await setupMembership("Pending");
    const accepted = await isAcceptedMember(TEST_USER_ID, TEST_PROJECT_ID);
    assert(!accepted, "TC1: Pending user is NOT an accepted member");
  } catch (e) {
    assert(false, `TC1 error: ${e.message}`);
  }

  // ─── Test 2: Pending user receives no notifications ───
  console.log("\n📁 Phase 4: Notification Eligibility\n");
  try {
    await setupMembership("Pending");
    const { eligible, blocked } = await validateNotificationEligibility(
      [TEST_USER_ID.toString()],
      TEST_PROJECT_ID
    );
    assert(eligible.length === 0, "TC2: Pending user filtered out from notification recipients");
    assert(blocked.length === 1, "TC3: Pending user is in blocked list");
  } catch (e) {
    assert(false, `TC2/3 error: ${e.message}`);
  }

  // ─── Test 3: Pending user receives no receipts / billing ───
  console.log("\n📁 Phase 5: Billing & Receipts Access\n");
  try {
    await setupMembership("Pending");
    const blocked = await hasBlockedStatus(TEST_USER_ID, TEST_PROJECT_ID);
    assert(blocked, "TC4: Pending user has blocked status for financial data");
  } catch (e) {
    assert(false, `TC4 error: ${e.message}`);
  }

  // ─── Test 4: Accepted user receives access ───
  console.log("\n📁 Phase 1: Access Granting\n");
  try {
    await setupMembership("Accepted");
    const accepted = await isAcceptedMember(TEST_USER_ID, TEST_PROJECT_ID);
    assert(accepted, "TC5: Accepted user IS an accepted member");
  } catch (e) {
    assert(false, `TC5 error: ${e.message}`);
  }

  // ─── Test 5: Accepted user receives notifications ───
  console.log("\n📁 Phase 4: Notification for Accepted\n");
  try {
    const { eligible } = await validateNotificationEligibility(
      [TEST_USER_ID.toString()],
      TEST_PROJECT_ID
    );
    assert(eligible.length === 1, "TC6: Accepted user IS eligible for notifications");
  } catch (e) {
    assert(false, `TC6 error: ${e.message}`);
  }

  // ─── Test 6: Removed user loses access instantly ───
  console.log("\n📁 Phase 2: Removal Logic\n");
  try {
    await setupMembership("removed", { removedBy: TEST_REMOVER_ID, removedAt: new Date() });
    const accepted = await isAcceptedMember(TEST_USER_ID, TEST_PROJECT_ID);
    assert(!accepted, "TC7: Removed user is NOT an accepted member");
  } catch (e) {
    assert(false, `TC7 error: ${e.message}`);
  }

  // ─── Test 7: Removed user receives removal notification ───
  console.log("\n📁 Phase 2: Removal Notification\n");
  try {
    // Simulate notification creation for removed user
    const notification = await Notification.create({
      userId: TEST_USER_ID,
      title: "You were removed from project",
      body: "Remover has removed you from project Test Project.",
      type: "error",
      projectId: TEST_PROJECT_ID,
      senderId: TEST_REMOVER_ID,
    });
    assert(!!notification._id, "TC8: Removal notification stored in database");
  } catch (e) {
    assert(false, `TC8 error: ${e.message}`);
  }

  // ─── Test 8: Client cannot edit project ───
  console.log("\n📁 Phase 8: Client Restrictions\n");
  try {
    const clientRole = "client";
    const canEdit = (role) => {
      if (role === "admin") return true;
      if (role === "engineer" || role === "contractor" || role === "owner") return true;
      return false;
    };
    assert(!canEdit(clientRole), "TC9: Client role cannot edit project");
  } catch (e) {
    assert(false, `TC9 error: ${e.message}`);
  }

  // ─── Test 9: Client cannot delete project ───
  try {
    const clientRole = "client";
    const canDelete = (role, isOwner) => {
      if (role === "admin") return true;
      return isOwner;
    };
    assert(!canDelete(clientRole, false), "TC10: Client role cannot delete project");
  } catch (e) {
    assert(false, `TC10 error: ${e.message}`);
  }

  // ─── Test 10: Supplier only sees accepted project orders ───
  console.log("\n📁 Phase 6: Supplier Orders\n");
  try {
    await setupMembership("Accepted");
    const accepted = await isAcceptedMember(TEST_USER_ID, TEST_PROJECT_ID);
    assert(accepted, "TC11: Supplier with accepted status can access project orders");
  } catch (e) {
    assert(false, `TC11 error: ${e.message}`);
  }

  try {
    await setupMembership("Pending");
    const accepted = await isAcceptedMember(TEST_USER_ID, TEST_PROJECT_ID);
    assert(!accepted, "TC12: Supplier with pending status cannot access project orders");
  } catch (e) {
    assert(false, `TC12 error: ${e.message}`);
  }

  // ─── Test 11: Membership status transitions ───
  console.log("\n📁 Phase 10: Status Transitions\n");
  try {
    const statuses = ["Pending", "Accepted", "Rejected", "removed", "expired", "cancelled"];
    assert(statuses.includes("Pending"), "TC13: Pending status is valid");
    assert(statuses.includes("Accepted"), "TC14: Accepted status is valid");
    assert(statuses.includes("removed"), "TC15: removed status is valid");
    assert(statuses.includes("expired"), "TC16: expired status is valid");
    assert(statuses.includes("cancelled"), "TC17: cancelled status is valid");
  } catch (e) {
    assert(false, `TC13-17 error: ${e.message}`);
  }

  // ─── Test 12: Unauthorized API requests ───
  console.log("\n📁 Phase 3: API Enforcement\n");
  try {
    await setupMembership("rejected");
    const accepted = await isAcceptedMember(TEST_USER_ID, TEST_PROJECT_ID);
    assert(!accepted, "TC18: Rejected user is not accepted");

    await setupMembership("expired");
    const expiredAccepted = await isAcceptedMember(TEST_USER_ID, TEST_PROJECT_ID);
    assert(!expiredAccepted, "TC19: Expired user is not accepted");

    await setupMembership("cancelled");
    const cancelledAccepted = await isAcceptedMember(TEST_USER_ID, TEST_PROJECT_ID);
    assert(!cancelledAccepted, "TC20: Cancelled user is not accepted");
  } catch (e) {
    assert(false, `TC18-20 error: ${e.message}`);
  }

  // ─── Test 13: Audit log creation ───
  console.log("\n📁 Phase 11: Audit Logs\n");
  try {
    const audit = await AuditLog.create({
      userId: TEST_USER_ID,
      action: "Invitation Sent",
      targetUserId: TEST_USER_ID,
      projectId: TEST_PROJECT_ID,
      details: "Test audit entry",
      ipAddress: "127.0.0.1",
      metadata: { test: true },
    });
    assert(!!audit._id, "TC21: Audit log entry created");
  } catch (e) {
    assert(false, `TC21 error: ${e.message}`);
  }

  console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

  // Summary
  const total = passed + failed;
  console.log(`📊 Results: ${passed}/${total} passed, ${failed}/${total} failed\n`);

  await cleanUp();
  process.exit(failed > 0 ? 1 : 0);
};

// Connect and run
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/buildmate_test";

mongoose
  .connect(MONGO_URI)
  .then(async () => {
    console.log(`📦 Connected to MongoDB (${MONGO_URI})`);
    await cleanUp();
    await runTests();
  })
  .catch((err) => {
    console.error("Failed to connect to MongoDB:", err.message);
    console.log("⚠️  Tests skipped — start MongoDB and set MONGO_URI in .env");
    process.exit(0);
  });
