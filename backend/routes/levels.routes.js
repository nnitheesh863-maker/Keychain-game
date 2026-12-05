const express = require("express");
const levelsController = require("../controllers/levels.controller");

const router = express.Router();

router.get("/", levelsController.listLevels);
router.get("/:levelId", levelsController.getLevel);

module.exports = router;
