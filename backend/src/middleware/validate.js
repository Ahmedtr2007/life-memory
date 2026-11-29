import { ZodError } from 'zod';

/**
 * Validate a request part with a schema from @life-memory/shared.
 * Usage: router.post('/auth/register', validate(registerSchema), controller.register);
 */
export function validate(schema, source = 'body') {
  return (req, res, next) => {
    try {
      req[source] = schema.parse(req[source]);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({
          error: 'Validation failed',
          issues: error.issues.map(({ path, message }) => ({ field: path.join('.'), message })),
        });
      }
      next(error);
    }
  };
}
