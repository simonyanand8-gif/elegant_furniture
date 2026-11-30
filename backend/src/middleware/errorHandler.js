import { ZodError } from 'zod';
import { config } from '../config/env.js';

export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Տվյալների վավերացման սխալ / Validation failed',
      details: err.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message
      }))
    });
  }

  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Անվավեր JSON հարցում / Malformed JSON body' });
  }

  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Հարցման չափը չափազանց մեծ է / Request payload too large' });
  }

  if (!config.isProduction) {
    console.error('[ServerError]', err);
  }

  return res.status(500).json({
    error: 'Ներքին սերվերի սխալ։ Խնդրում ենք կրկին փորձել։'
  });
}
