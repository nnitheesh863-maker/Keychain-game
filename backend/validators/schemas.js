const { z, ZodError } = require("zod");
const { ValidationError } = require("../utils/errors");

function validate(schema) {
  return async (req, res, next) => {
    try {
      const parsed = await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      req.validated = parsed;
      return next();
    } catch (err) {
      if (err instanceof ZodError) {
        const details = err.errors.map((e) => ({
          field: e.path.join("."),
          message: e.message,
        }));
        return next(new ValidationError("Validation failed", details));
      }
      return next(err);
    }
  };
}

const registerSchema = z.object({
  body: z.object({
    username: z
      .string()
      .trim()
      .min(3, "Username must be at least 3 characters")
      .max(24, "Username cannot exceed 24 characters")
      .regex(/^[a-zA-Z0-9_-]+$/, "Username may only contain letters, numbers, _ and -"),
    email: z.string().trim().email("Valid email address required").toLowerCase(),
    password: z
      .string()
      .min(6, "Password must be at least 6 characters")
      .max(128, "Password too long"),
  }),
});

const loginSchema = z.object({
  body: z.object({
    email: z.string().trim().email("Valid email address required").toLowerCase(),
