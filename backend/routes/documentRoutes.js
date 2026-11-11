const router = require("express").Router();
const multer = require("multer");
const c = require("../controllers/documentController");
const { protect, authorize } = require("../helper/auth");

// Store file in memory so we can validate and then stream to GridFS
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB hard limit
});

// Trainer / Dietitian upload their own docs
router.post(
  "/upload",
  protect,
  authorize("trainer", "dietitian"),
  upload.single("file"),
  c.upload,
);

// List documents — owner can pass ?userId=; staff see their own
router.get("/", protect, authorize("owner", "trainer", "dietitian"), c.list);

// View / stream a document from GridFS — owner can view any; staff see own only
router.get(
  "/:fileId/view",
  protect,
  authorize("owner", "trainer", "dietitian"),
  c.view,
);

// Delete a document (staff own only; owner can delete any via separate middleware if needed)
router.delete(
  "/:docId",
  protect,
  authorize("trainer", "dietitian"),
  c.remove,
);

module.exports = router;
