# Checkpoint Log

**Current Item:** F1 (Member health edit locked after Owner approval)  
**Last Completed Item:** Initialization & DB Backup (`backups/2026-11-15T06-23-17-940Z`)  
**Last Updated:** November 15, 2026  

### Environment Status
- MongoDB: Running on port 27017
- Backend: Running on port 5000 (task-3712)
- ML Microservice: Running on port 8000
- React Frontend: Running on port 3000
- Android Emulator: `emulator-5554` connected

### Current Action
Implementing Item F1:
- Updated `backend/models/ChangeRequest.js` schema with `editUnlocked`, `unlockExpiresAt`, `consumedAt`, `resultingHealthVersion`, `areas`.
- Now updating `backend/controllers/ownerController.js` and `backend/controllers/memberController.js` to implement permission unlock and consumption lifecycle.
