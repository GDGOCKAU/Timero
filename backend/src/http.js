export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const databaseErrors = {
  P0002: [404, 'not_found', 'The requested resource was not found.'],
  55000: [409, 'state_conflict', 'The operation conflicts with the current state or available balance.'],
  23503: [409, 'item_unavailable', 'The copy is unavailable for this operation.'],
  23505: [409, 'resource_conflict', 'The resource is already in use.'],
  '22023': [409, 'request_conflict', 'The request conflicts with an existing operation.'],
};

const requestErrors = {
  400: ['invalid_request', 'The request is invalid.'],
  413: ['payload_too_large', 'The request body is too large.'],
  415: ['unsupported_media_type', 'The request content type is unsupported.'],
};

export function sendError(error, request, reply) {
  let details;
  if (error instanceof ApiError) {
    details = [error.status, error.code, error.message];
  } else if (error.validation) {
    details = [400, ...requestErrors[400]];
  } else if (error.code?.startsWith('FST_') && requestErrors[error.statusCode]) {
    details = [error.statusCode, ...requestErrors[error.statusCode]];
  } else if (Object.hasOwn(databaseErrors, error.code)) {
    details = databaseErrors[error.code];
  } else if (isDatabaseUnavailable(error)) {
    details = [503, 'database_unavailable', 'PostgreSQL is unavailable.'];
  } else {
    details = [500, 'internal_error', 'The request could not be completed.'];
  }
  const [status, code, message] = details;
  if (status >= 500) {
    request.log.warn({ status, code, diagnostic: safeDiagnostic(error) }, 'Request failed');
  }
  return reply.code(status).send({ error: { code, message } });
}

export function safeDiagnostic(error) {
  return typeof error.code === 'string' && /^[A-Z0-9_]{1,32}$/.test(error.code) ? error.code : undefined;
}

function isDatabaseUnavailable(error) {
  return /^(08[A-Z0-9]{3}|53[A-Z0-9]{3}|57P0[123]|57014|ECONNREFUSED|ECONNRESET|ENOTFOUND|ETIMEDOUT|EPIPE|EHOSTUNREACH|ENETUNREACH)$/.test(error.code || '') ||
    /^(Connection terminated|Query read timeout|timeout exceeded when trying to connect)/.test(error.message);
}

export const object = (properties, required = Object.keys(properties)) => ({
  type: 'object', properties, required, additionalProperties: false,
});
export const text = (maxLength, minLength = 1) => ({ type: 'string', minLength, maxLength });
export const studyDurationSeconds = { type: 'integer', minimum: 1, maximum: 21600 };
export const id = { type: 'string', pattern: '^[1-9][0-9]{0,18}$' };
export const publicId = text(120);
export const page = {
  limit: { type: 'integer', minimum: 1, maximum: 100, default: 50 },
  offset: { type: 'integer', minimum: 0, maximum: 1000000, default: 0 },
};
export const department = { type: 'string', enum: ['tech', 'pr', 'cme', 'media'] };

export function dbId(value) {
  if (BigInt(value) > 9223372036854775807n) {
    throw new ApiError(400, 'invalid_request', 'The resource ID is out of range.');
  }
  return value;
}

export function progress(row) {
  return { savedSeconds: Number(row.saved_seconds), xp: Number(row.xp), level: row.level, coinBalance: Number(row.coin_balance) };
}
