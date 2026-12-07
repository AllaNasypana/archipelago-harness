# EPIC-09 — Settings and Localization

**Product:** Archipelago  
**Mockups:** [`account-settings-profile.png`](../design/mockups/epic-01-auth/account-settings-profile.png), [`google-sign-in-screens.png`](../design/mockups/epic-01-auth/google-sign-in-screens.png) (Account for a Google-only user, Delete Account) — corrections in [design/README.md](../design/README.md); there is no mockup of the Settings page  
**Document type:** MVP functional specification  
**Language:** English  
**Status:** **Proposed (2026-11-25)** — written from the approved BRD §8.2 (FR-008–FR-011, FR-046) and FR-048 by owner decision D27. It adds no business rule; §10 lists what the BRD leaves open. Approved at its backlog gate (`/so:epic`)  
**Dependencies:** EPIC-01 (identity, sessions, email, Google sign-in); EPIC-02…EPIC-08 (their data is removed by account deletion); ADR-014 (`weeks` module, timezone changes)  
**Delivery:** after EPIC-08 — see §9

## 1. Purpose and outcome

The user manages their own account: name, timezone, interface language, password, email status, and permanent deletion of the account with all its data. EPIC-01 delivered the identity these pages act on and deferred everything on the Account and Settings pages to this epic.

### In scope

- **Account page** (`/account`): Full Name, email verification status and resend, sign-in method, Change Password, Delete Account.
- **Settings page** (`/settings`): timezone and interface language.
- The interface language saved on the account and applied on every device.
- The profile-menu shortcuts and the sidebar Workspace links that open these pages.
- The "Your password was changed" email for a change made on the Account page (FR-048).

### Out of scope

- Avatar upload — initials only (D5).
- Data export — post-MVP (D6).
- Changing the account email; unlinking Google or managing connected accounts; MFA (BRD §3.2).
- The complete Ukrainian translation pass and bilingual QA of the whole product — EPIC-11. This epic delivers the language *preference*; every epic delivers its own `en` and `uk` strings (BR-032).
- Workspace settings, members, roles (post-MVP).

## 2. Pages and navigation

| Page | Route | Content (BRD A9) |
|---|---|---|
| Account | `/<locale>/account` | Full Name; email status and resend; sign-in method; Change Password; Delete Account |
| Settings | `/<locale>/settings` | Timezone; interface language |

- Both pages live in the protected app shell (FR-045) and are opened from the sidebar **Workspace** group.
- The profile menu gains its shortcuts (FR-045, D-01-07): **Account Settings**, **Security** and **Email** open the matching section of Account; **Preferences** opens Settings. Log out stays the only logout entry point.
- Each form saves on its own; there is no page-wide Save.

## 3. Requirements

### 3.1 Profile — Full Name (FR-008)

- **SET-01.** Account shows the Full Name and lets the user change it. The rule is BR-006: required, trimmed, 2–100 characters — the same rule and the same shared validation vectors as registration (ADR-004).
- **SET-02.** After a save the header profile button and menu show the new name and initials without a new sign-in.
- **SET-03.** The email address is shown read-only.

### 3.2 Timezone (FR-008, BR-018)

- **SET-04.** Settings shows the profile timezone (set at registration from the browser, fallback UTC) and lets the user choose another IANA timezone.
- **SET-05.** A change applies from the **next calendar week**. The current week and all past weeks keep their timezone; history is never re-bucketed. A week's timezone is fixed when the week starts (D22), so a later change before next Monday replaces an earlier one.
- **SET-06.** After a change the page states the week from which the new timezone applies, and that the current week keeps the previous one.
- **SET-07.** The timezone is stored as an IANA name and validated on the server against the timezones the platform knows.

### 3.3 Interface language (FR-009, BR-032)

- **SET-08.** The language can be changed in Settings and with the header toggle **EN / УКР** (A4). All interface text switches; data, calculations and user-authored content do not change and are never translated.
- **SET-09.** The choice of a signed-in user is saved on the account. On the next sign-in — also on another device — the interface opens in the saved language.
- **SET-10.** A visitor's choice on the auth pages (D-01-05) applies to that browser only. An account without a saved language keeps the current behaviour.
- **SET-11.** Once a language is saved on the account, emails to that account use it (FR-048); until then the rule of D-01-04 holds (the language of the triggering request, `en` fallback).

### 3.4 Email status (FR-011)

- **SET-12.** Account always shows **Verified** or **Unverified** (EPIC-01 EV-05, UI-13).
- **SET-13.** An Unverified account can resend the verification email from Account, under the BR-004 cooldown and the EPIC-01 resend rules; the response never reveals more than the Dashboard banner does.
- **SET-14.** An account registered or linked with Google shows Verified and **Signed in with Google** (EPIC-01 UI-20).

### 3.5 Change Password (FR-010, GOOG-08)

- **SET-15.** With the current password and a new password that meets BR-002, the password changes, the current session stays signed in and every other session is revoked.
- **SET-16.** A wrong current password is rejected without detail; the attempt is rate-limited like a sign-in (NFR-008).
- **SET-17.** A Google-only account (no password) does not see Change Password; it sets its first password through Forgot Password (FR-006, D20), after which Change Password appears.
- **SET-18.** A successful change sends the "Your password was changed" email (FR-048) after commit, through the outbox.

### 3.6 Delete Account (FR-046, BR-029, NFR-011)

- **SET-19.** Deletion needs proof and an explicit confirmation that names what is deleted:
  - an account with a password re-enters it;
  - a Google-only account signs in with Google again, and that sign-in must be at most 5 minutes old (D21, ADR-002).
- **SET-20.** On success the User, the Workspace and its Membership, and all Projects, Goals, Contributions, Progress Events, Weekly Plans, Reflections, week records, sessions, tokens, external identities and pending outbox messages of that account are permanently deleted from the live database, in one transaction. Finalized weeks are no exception (BR-029).
- **SET-21.** Every session of the account ends; the browser is returned to a public page that confirms the deletion.
- **SET-22.** The same email can register again as a new account with no trace of the old one.
- **SET-23.** A wrong password, a cancelled confirmation, a cancelled or stale Google re-authentication, or any failure deletes nothing.
- **SET-24.** Backups that still contain the data expire with the backup retention (30 days, A8). The confirmation text says that deletion is permanent and cannot be undone.

## 4. Acceptance criteria

### Account and Settings pages
- **SET-AC-01:** A signed-in user opens Account and Settings from the sidebar Workspace group and from the profile-menu shortcuts; a visitor is sent to Login.
- **SET-AC-02:** Account shows Full Name, the read-only email, the email status, the sign-in method, Change Password (when a password exists) and Delete Account; Settings shows timezone and language. No avatar upload is offered.

### Profile
- **SET-AC-03:** A Full Name of 2–100 characters after trimming is saved and shown in the header at once; a shorter, longer or empty name shows an inline error and saves nothing.
- **SET-AC-04:** The server rejects an invalid Full Name with the same rule as registration, whatever the client sent.

### Timezone
- **SET-AC-05:** After a timezone change the current week's boundaries, "today" and every past week are unchanged; the next week starts at Monday 00:00 in the new timezone.
- **SET-AC-06:** Two changes in one week leave only the last one in effect from next Monday.
- **SET-AC-07:** A value that is not a known IANA timezone is rejected by the server.
- **SET-AC-08:** The page states from which week the new timezone applies.

### Language
- **SET-AC-09:** Changing the language in Settings or with the header toggle switches all interface text and leaves user content and numbers unchanged.
- **SET-AC-10:** After a signed-in user changes the language, a sign-in in another browser opens the interface in that language.
- **SET-AC-11:** A visitor's toggle on an auth page changes no account.

### Email status
- **SET-AC-12:** An Unverified account sees Unverified and a resend action with the BR-004 cooldown; a Verified one sees Verified and no resend.
- **SET-AC-13:** A Google-registered or Google-linked account sees Verified and "Signed in with Google".

### Change Password
- **SET-AC-14:** A correct current password with a compliant new one changes the password; the current session keeps working and a session open elsewhere is ended.
- **SET-AC-15:** A wrong current password or a non-compliant new one changes nothing; repeated wrong attempts are rate-limited.
- **SET-AC-16:** A Google-only account sees no Change Password; after it sets a password through Forgot Password, the section appears.
- **SET-AC-17:** A successful change sends "Your password was changed" to the account email; the email contains no password, token or sign-in link.

### Delete Account
- **SET-AC-18:** With the correct password and the explicit confirmation, the account and every record of its Workspace no longer exist in the live database, and every session of the account is ended.
- **SET-AC-19:** With a Google sign-in at most 5 minutes old and the confirmation, a Google-only account is deleted the same way; an older or cancelled re-authentication deletes nothing.
- **SET-AC-20:** A wrong password or a cancelled dialog deletes nothing and keeps the user signed in.
- **SET-AC-21:** Deletion removes data of finalized weeks too, and no queued email for the account is sent afterwards.
- **SET-AC-22:** If any part of the deletion fails, nothing is deleted.
- **SET-AC-23:** After deletion the same email registers as a new account that sees none of the old data.
- **SET-AC-24:** Another account's data is untouched by a deletion.

## 5. Cross-epic contracts

- **Deletion contract.** Every module that stores Workspace data — `projects`, `goals`, `contributions`, `focus`, `reflections`, `weeks`, and any read model kept by `analytics` — publishes one application contract "delete everything of this Workspace" that runs inside the caller's transaction. Tables carry `workspace_id` (ADR-011), so each module deletes its own rows; no module deletes another's. EPIC-02…08 are delivered first, so their contract methods are added by this epic's stories, one module at a time.
- **Deletion workflow.** `workflows/account-deletion/` coordinates one Unit of Work (AGENTS.md §3.9): verify the proof through `identity`, call each module's deletion contract in dependency order (children before parents), delete the Workspace and Membership through `workspaces`, then the User, sessions, tokens and identities through `identity`, and purge the account's pending outbox messages.
- **Timezone.** A change is written through the `weeks` contract as an entry effective from next Monday (ADR-014); `identity` keeps the profile value the form shows.
- **Language.** The saved language is a profile attribute owned by `identity`; the BFF applies it after sign-in. It never changes stored data (BR-032).
- **BFF session.** Deletion and Change Password change which sessions are valid (ADR-010); the BFF clears or keeps its own session row accordingly, as it does for sign-out and reset in EPIC-01.

## 6. Security and privacy

- Change Password and Delete Account are the two most sensitive actions after sign-in: both need fresh proof, both are rate-limited, both are CSRF-protected BFF routes (AGENTS.md §7).
- The Google re-authentication for deletion reuses the EPIC-01 flow (ADR-002) with a purpose that cannot be confused with a sign-in: a re-authentication never creates, links or signs in an account, and its result is bound to the session that asked for it.
- Deletion is logged by user ID and counts only — no email, name or content (NFR-004). The log line outlives the account by design.
- Responses to Change Password do not reveal whether the current password was the problem beyond the generic rejection (FR-010).
- NestJS authorizes every action for the signed-in principal only; no endpoint takes a user or Workspace ID (ADR-011).

## 7. UI notes

- Account follows `account-settings-profile.png` without the avatar (D5) and, for a Google-only user, the "Account Access — Signed in with Google" card of `google-sign-in-screens.png`; the timezone row drawn there belongs on Settings (A9).
- The Delete Account dialog names the data that will be deleted and offers the proof that fits the account (password field, or Continue with Google) and Cancel (design README, EPIC-01 section).
- Settings has no mockup: it is built from the shared form and card styles (`web-patterns.md` §9); nothing is inferred from other mockups.
- Both pages have no horizontal page scroll at 320 px (NFR-006).

## 8. QA scenarios

| # | Scenario | Expected |
|---|---|---|
| 1 | Change name to 1 character, to 101 characters, to spaces | Inline error, nothing saved |
| 2 | Change timezone on Wednesday, add a Contribution dated today | Contribution lands in the current week by the old timezone |
| 3 | Change timezone twice before Monday | Next week uses the last choice |
| 4 | Switch to УКР, sign in on another browser | Interface opens in Ukrainian |
| 5 | Change password while signed in on two browsers | This browser stays signed in; the other one is sent to Session Expired |
| 6 | Google-only account opens Account | No Change Password; "Signed in with Google" |
| 7 | Delete an account that has finalized weeks | Everything is gone; the email can register again |
| 8 | Start deletion with Google, wait more than 5 minutes, confirm | Nothing deleted; the user is asked to re-authenticate |
| 9 | Delete account A while account B exists | B's data unchanged |
| 10 | Deletion with a queued verification email | The email is never sent |

## 9. Delivery notes

- **Order.** Delivered after EPIC-08: the deletion workflow must cover every module, and a deletion contract added before a module exists would be untested. Parts with no such dependency — Full Name, language, email status, Change Password — can be cut first in the backlog; timezone depends on the `weeks` module (EPIC-04).
- **Risk.** Change Password, the Google re-authentication and the deletion workflow are `risk: high` (authentication, sessions, cross-module transaction).
- **Tests.** Deletion needs an integration test that seeds every module's tables for two accounts, deletes one and asserts that no row of it remains and every row of the other does. The test fails when a new table with `workspace_id` is not covered.
- **Carried over from EPIC-01:** GOOG-08, UI-13, UI-20, the profile-menu shortcuts (D-01-07, D-01-08), the deletion re-authentication of ADR-002.

## 10. Open items (not approved behaviour)

1. **Where deletion lands.** The BRD says sessions are revoked; the page shown afterwards (Login with a confirmation message is the obvious candidate) and its text are not specified.
2. **Language of an existing account.** Whether the first sign-in after this epic saves the current interface language on the account, or the account stays without one until the user changes it.
3. **Timezone picker.** The list shown (all IANA zones, or a grouped subset) and how the current offset is displayed.
4. **A pending timezone change.** Whether the user can see and cancel a change that has not taken effect yet (SET-06 only requires stating it).
5. **Unverified account and deletion.** The BRD does not restrict deletion to Verified accounts; confirm that an Unverified account can delete itself with its password.

6. **The week boundary after a timezone change** (handed off by EPIC-04, owner, 2026-12-08). Between the end of the last week in the old timezone and the start of the next week in the new one there is a gap of some hours (a move west) or an overlap (a move east), and ADR-014 defines "today" by "the week that contains the instant", which a gap has not and an overlap has twice. Suggested rule, to be confirmed and written into ADR-014 by the timezone story: the current week is the latest week that has started, and "today" is the date in its timezone, so the date never goes back. Unreachable before this epic: nothing changes a timezone earlier.

Items 1–5 are product questions for the owner, asked at the story clarification that first needs each; item 6 is answered with the ADR-014 amendment.

## 11. Definition of Done

- SET-AC-01…24 are covered by automated tests; the deletion test of §9 passes.
- Every string exists in `en` and `uk`.
- The deletion contract is implemented by every module that owns Workspace data, and `apps/api/AGENTS.md` lists `workflows/account-deletion/`.
- The open items of §10 are answered and recorded in the BRD or the epic decisions.

## Shared MVP mobile release gate (BRD NFR-006, D9)

Responsive web, no native app. Account and Settings have no horizontal page scroll at 320 px.

## Shared MVP localization release gate (approved 2026-11-09)

The first MVP release supports English (`en`, default) and Ukrainian (`uk`). Every string of this epic is externalized with both keys from the start; user-authored content is never translated (BR-032).

## Revision log

| Change | Source |
|---|---|
| 2026-11-25: created from BRD §8.2 so the delivery workflow can activate the epic; EPIC-01 carry-overs and the cross-module deletion contract stated. No business rule added | BRD FR-008–011, FR-046, FR-048, A9, D5, D6, D21, D22, D27; ADR-011, ADR-014; D-01-07, D-01-08 |
| 2026-11-28: width 360 → 320 px (SET, mobile gate) | BRD D33 (NFR-006) |
| 2026-12-08: §10 item 6 — the week boundary after a timezone change, handed off by EPIC-04 | owner; BRD BR-013 (v1.7), ADR-014 |
