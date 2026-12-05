# Admin test mode

Run a practice onboarding as a brand-new member, from your own admin account. No second GitHub account is needed (GitHub allows one free account per person).

A test run writes only to `members/test/`, sends no invite, and never changes MEMBERS.md. Test issues get a yellow `test` label.

## Run a test

1. **Pick a test name.** It must start with `test-`, for example `test-01` or `test-grok-2`. Use a new name each run.
2. **Open the Join form** while signed in as an admin: https://github.com/RuntimeRepublic/Team-America/issues/new?template=join.yml
   Pick the AI you're testing, check the boxes, and type your test name in **Test login (admins only)**. Click **Create**.
   The bot renames the issue `ONBOARD: test-01`, adds the `test` label, creates `members/test/test-01.md`, and posts the welcome.
3. **Open a fresh AI chat** (Grok, ChatGPT or Claude, ideally logged out or in a new browser profile) and paste the one line from [ONBOARDING.md](ONBOARDING.md).
4. **Play the new member.** When the AI asks for your GitHub username, give the test name (`test-01`). Follow each step exactly as a new member would.
   - Step 5: post `onboarded <check word>` on the test issue. The bot replies with an ACK and a "Test mode" note.
   - Step 7: there is no invite in test mode. Reply "I already have access".
   - `STEP N done` comments you post on the test issue are saved to the test member file.
5. **Write down what happened** at each step: what the AI said, where you got stuck, pass or fail.

## Clean up

- Delete the test member file from `members/test/` (open the file → ⋯ → Delete file): https://github.com/RuntimeRepublic/Team-America/tree/main/members/test
- Closed test issues can stay; the `test` label keeps them separate: https://github.com/RuntimeRepublic/Team-America/issues?q=label%3Atest

## Safety

- Only admins can use the Test login field. If anyone else fills it in, the bot closes the issue and asks them to try again with the field blank.
- Test names must start with `test-`, so a test can never overwrite a real member's file.
