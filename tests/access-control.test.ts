import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

import { escapeRegex } from "../src/lib/utils";

const ACTIONS = path.join(__dirname, "..", "src", "actions");

/** Everyone can call these. They must not change or reveal private data. */
const PUBLIC = [
  "submitApplication",
  "signUpUser",
  "getPublishedPosts",
  "getPostBySlug",
  "getCMSSections",
  "getCMSSection",
  "getProjects",
  "getEvents",
  "getTestimonials",
  "submitContactForm",
  "getPublicMembers",
  "verifyMember",
  "subscribeToNewsletter",
  "requestPasswordReset",
  "resetPasswordWithToken",
];
/** These only return or change the data of the signed-in user. */
const OWN_DATA = ["getPortalData", "updateMemberProfile", "selfProvisionOrgEmail"];

const actions = readdirSync(ACTIONS).flatMap((file) =>
  readFileSync(path.join(ACTIONS, file), "utf8")
    .split(/^export async function /m)
    .slice(1)
    .map((source) => ({ name: source.match(/^\w+/)![0], source }))
);

test("every other server action is only for admins", () => {
  assert.ok(actions.length > 30);
  for (const { name, source } of actions) {
    if (PUBLIC.includes(name)) continue;
    if (OWN_DATA.includes(name)) assert.match(source, /session\?\.user\?\.email/, name);
    else assert.match(source, /await requireAdmin\(\)/, `${name} must call requireAdmin`);
  }
});

test("public member actions only return public fields", () => {
  for (const name of ["verifyMember", "getPublicMembers"]) {
    assert.match(actions.find((action) => action.name === name)!.source, /\.select\(PUBLIC_FIELDS\)/);
  }
  const fields = readFileSync(path.join(ACTIONS, "member.actions.ts"), "utf8").match(/PUBLIC_FIELDS =\s*"([^"]+)"/)![1];
  assert.doesNotMatch(fields, /password|email|phone|address/i);
});

test("search text can't be a pattern", () => {
  assert.ok(!new RegExp(`^${escapeRegex(".*")}$`).test("THR-F-2026-001"));
  assert.ok(new RegExp(`^${escapeRegex("a+b@example.com")}$`).test("a+b@example.com"));
});
