const express = require("express");
const resultsController = require("../controllers/results.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { validate, submitResultSchema } = require("../validators/schemas");

const router = express.Router();

router.post("/", authenticate, validate(submitResultSchema), resultsController.submitResult);
router.get("/history", authenticate, resultsController.getHistory);

module.exports = router;
