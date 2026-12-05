const { LEVELS_CATALOG, getLevelMeta } = require("../utils/levelCatalog");
const { NotFoundError } = require("../utils/errors");

function listLevels(req, res) {
  res.json({ status: "success", data: { levels: LEVELS_CATALOG } });
}

function getLevel(req, res, next) {
  const level = getLevelMeta(req.params.levelId);
  if (!level) {
    return next(new NotFoundError("Level not found"));
  }
  return res.json({ status: "success", data: { level } });
}

module.exports = { listLevels, getLevel };
