const jwt = require("jsonwebtoken");
const env = require("../config/environment");
const { UnauthorizedError } = require("../utils/errors");

function authenticate(req, res, next) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    return next(new UnauthorizedError("Authentication token required"));
  }
  const token = header.slice(7).trim();
  if (!token) {
    return next(new UnauthorizedError("Authentication token required"));
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    req.user = {
      playerId: payload.playerId,
      username: payload.username,
      email: payload.email,
    };
    return next();
  } catch {
    return next(new UnauthorizedError("Invalid or expired authentication token"));
  }
}

module.exports = { authenticate };
