/**
 * Security Gate Middleware
 * Phase 1: Auth & Security Foundation
 * 
 * Provides common security headers and enforcement hooks
 * for protected routes.
 */

const securityGate = (req, res, next) => {
  // Prevent clickjacking
  res.setHeader('X-Frame-Options', 'DENY');
  
  // XSS Protection
  res.setHeader('X-XSS-Protection', '1; mode=block');
  
  // MIME type sniffing protection
  res.setHeader('X-Content-Type-Options', 'nosniff');
  
  // Referrer policy
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // Pass to next middleware
  next();
};

module.exports = securityGate;