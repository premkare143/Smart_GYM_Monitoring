const router = require("express").Router();
const c = require("../controllers/notificationController");
const { protect } = require("../helper/auth");

router.use(protect);
router.get("/", c.listNotifications);
router.get("/since", c.getSince);
router.get("/unread-count", c.getUnreadCount);
router.put("/read-all", c.markAllRead);
router.put("/:id/read", c.markOneRead);
router.delete("/:id", c.softDeleteOne);

router.post("/announcements", c.createAnnouncement);
router.get("/announcements", c.listAnnouncements);

module.exports = router;
