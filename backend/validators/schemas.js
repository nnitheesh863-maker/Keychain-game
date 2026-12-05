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
    password: z.string().min(1, "Password is required"),
  }),
});

const updateProfileSchema = z.object({
  body: z.object({
    username: z
      .string()
      .trim()
      .min(3, "Username must be at least 3 characters")
      .max(24, "Username cannot exceed 24 characters")
      .regex(/^[a-zA-Z0-9_-]+$/, "Username may only contain letters, numbers, _ and -"),
  }),
});

const updateProgressSchema = z.object({
  body: z.object({
    unlockedLevels: z.array(z.number().int().min(1).max(5)).min(1).max(5),
    completedLevels: z.array(z.number().int().min(1).max(5)).max(5),
    highestLevel: z.number().int().min(1).max(5),
    totalScore: z.number().int().min(0).max(50000).optional(),
  }),
});

const submitResultSchema = z.object({
  body: z.object({
    levelId: z.number().int().min(1).max(5),
    score: z.number().int().min(0).max(10000),
    completionTime: z.number().positive().max(300),
    stars: z.number().int().min(1).max(3),
    keysCollected: z.number().int().min(1).max(10),
    damageTaken: z.number().int().min(0).max(10).optional(),
    wrongAttempts: z.number().int().min(0).max(50).optional(),
  }),
});

module.exports = {
  validate,
  registerSchema,
  loginSchema,
  updateProfileSchema,
  updateProgressSchema,
  submitResultSchema,
};
