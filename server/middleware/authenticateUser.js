import { validateAccessToken } from '../services/authService.js';

export async function authenticateUser(req, res, next) {
  const match = req.get('authorization')?.match(/^Bearer\s+([^\s]+)$/i);
  if (!match) return res.status(401).json({ error: 'Authentication is required.' });
  try {
    req.user = await validateAccessToken(match[1]);
    next();
  } catch (error) {
    next(error);
  }
}
