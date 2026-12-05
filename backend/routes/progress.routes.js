const express = require("express");
const progressController = require("../controllers/progress.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { validate, updateProgressSchema } = require("../validators/schemas");

const router = express.Router();

router.get("/", authenticate, progressController.getProgress);
router.put(
  "/",
  authenticate,
  validate(updateProgressSchema),
  progressController.updateProgress,
);

module.exports = router;
