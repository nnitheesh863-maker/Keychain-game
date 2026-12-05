const { AppError, ConflictError, NotFoundError } = require("../utils/errors");
const env = require("../config/environment");

function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function notFoundHandler(req, res, next) {
  next(new NotFoundError(`Route not found: ${req.method} ${req.originalUrl}`));
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  // Handle MongoDB duplicate key error cleanly
  if (err && err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || "field";
    const conflict = new ConflictError(`An account with that ${field} already exists`);
    return res.status(conflict.statusCode).json({
      status: "error",
      message: conflict.message,
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      status: "error",
      message: err.message,
      ...(err.details ? { errors: err.details } : {}),
    });
  }

  if (env.NODE_ENV !== "test") {
    console.error("[ServerError]", err);
  }

  return res.status(500).json({
    status: "error",
    message:
      env.NODE_ENV === "production"
        ? "Internal server error"
        : err.message || "Internal server error",
  });
}

module.exports = {
  asyncHandler,
  notFoundHandler,
  errorHandler,
};
