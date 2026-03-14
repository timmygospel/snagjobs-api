import { Request, Response, NextFunction } from 'express';
import { jwtVerify, createRemoteJWKSet, JWTPayload } from 'jose';
import { findOrCreateUserUseCase } from '@modules/users/userModule';

/**
 * Builds a token verifier function based on environment configuration.
 *
 * Production:  set OAUTH_JWKS_URI to verify RS256 tokens from your OAuth provider.
 *              Optionally set OAUTH_ISSUER and OAUTH_AUDIENCE for stricter validation.
 *
 * Development: set JWT_SECRET to verify HS256 tokens signed with a shared secret.
 *
 * The verifier is created lazily on first request so that environment variables
 * set in test setup files are picked up before the function runs.
 */
let cachedVerifier: ((token: string) => Promise<{ payload: JWTPayload }>) | null = null;

function getVerifier(): (token: string) => Promise<{ payload: JWTPayload }> {
  if (cachedVerifier) return cachedVerifier;

  const jwksUri = process.env.OAUTH_JWKS_URI;
  const jwtSecret = process.env.JWT_SECRET;

  if (jwksUri) {
    // RS256 – verify against the provider's public JWKS
    const JWKS = createRemoteJWKSet(new URL(jwksUri));
    cachedVerifier = (token) =>
      jwtVerify(token, JWKS, {
        issuer: process.env.OAUTH_ISSUER,
        audience: process.env.OAUTH_AUDIENCE,
      });
  } else if (jwtSecret) {
    // HS256 – verify against a shared secret (development only)
    const secret = new TextEncoder().encode(jwtSecret);
    cachedVerifier = (token) => jwtVerify(token, secret);
  } else {
    throw new Error('Authentication is not configured: set OAUTH_JWKS_URI or JWT_SECRET');
  }

  return cachedVerifier;
}

/**
 * authenticate middleware
 *
 * Validates the Bearer token from the Authorization header, maps the `sub`
 * claim to an internal user record (creating it if this is the first request),
 * and attaches the user to req.user for downstream handlers.
 *
 * Responds with 401 if:
 * - No Authorization header is present
 * - The token is missing, expired, or has an invalid signature
 */
export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Missing or malformed Authorization header' });
    return;
  }

  const token = authHeader.slice(7); // strip "Bearer "

  try {
    const { payload } = await getVerifier()(token);

    if (!payload.sub) {
      res.status(401).json({ message: 'Token is missing sub claim' });
      return;
    }

    // Look up the user in the database (or create them on first login)
    const user = await findOrCreateUserUseCase.execute({
      oauthSubject: payload.sub,
      email: typeof payload.email === 'string' ? payload.email : '',
      name: typeof payload.name === 'string' ? payload.name : '',
    });

    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
}

/**
 * Resets the cached verifier. Used in tests to allow env vars to be changed
 * between test suites without module re-loading.
 */
export function resetVerifierCache(): void {
  cachedVerifier = null;
}
