import jwt from 'jsonwebtoken';
import { store } from '../data/store.js';

const JWT_SECRET = process.env.JWT_SECRET || 'greenloop-dev-secret-change-in-prod';

export function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name },
    JWT_SECRET,
    { expiresIn: '7d' },
  );
}

export function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    // Allow demo header x-demo-user-id for quick local testing if Bearer omitted
    const demoId = req.headers['x-demo-user-id'];
    if (demoId) {
      const demoUser = store.data.users.find((u) => u.id === demoId);
      if (demoUser) {
        req.user = demoUser;
        return next();
      }
    }
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = store.data.users.find((u) => u.id === decoded.id);
    if (!user) {
      return res.status(401).json({ success: false, error: 'User account not found' });
    }
    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ success: false, error: 'Invalid or expired token' });
  }
}

export function requireModuleAccess(moduleId) {
  return (req, res, next) => {
    const role = req.user?.role;
    const matrix = store.data.platformConfig.rolePermissions;
    const allowed = matrix[role] || [];
    if (role === 'super_admin' || allowed.includes(moduleId)) {
      return next();
    }
    return res.status(403).json({
      success: false,
      error: `Role '${role}' does not have permission for module '${moduleId}'`,
    });
  };
}
