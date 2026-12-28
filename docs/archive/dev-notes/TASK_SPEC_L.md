# TASK L Specification (Saved Checkpoint)
- Never insert documents directly into MongoDB for new data; all data must be created through real API endpoints with real login tokens.
- Keep Owner account unchanged. Wipe old member/trainer/dietitian data only after a backup <30 min old.
- Remove scripts/reset_and_seed.js from the working tree.
- Document real workflow in docs/WORKFLOW_NOTES.md and fresh logins in docs/TEST_ACCOUNTS.md.
