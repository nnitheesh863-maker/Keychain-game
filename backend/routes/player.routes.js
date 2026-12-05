const express = require("express");
const playerController = require("../controllers/player.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { validate, updateProfileSchema } = require("../validators/schemas");

const router = express.Router();

router.get("/profile", authenticate, playerController.getProfile);
router.put(
  "/profile",
  authenticate,
  validate(updateProfileSchema),
  playerController.updateProfile,
);

module.exports = router;
