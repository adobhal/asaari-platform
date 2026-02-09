import { Router } from 'express';
import { AuthService } from '../../services/auth.service.js';
import { registerDto, loginDto } from '../../dto/auth.dto.js';
import { validate } from '../middleware/validator.middleware.js';
import { authenticate, AuthRequest } from '../middleware/auth.middleware.js';

const router = Router();
const authService = new AuthService();

router.post('/register', validate(registerDto), async (req, res, next) => {
  try {
    const user = await authService.register(req.body);
    res.status(201).json({ user });
  } catch (error) {
    next(error);
  }
});

router.post('/login', validate(loginDto), async (req, res, next) => {
  try {
    const result = await authService.login(req.body);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token required' });
    }

    const tokens = await authService.refreshToken(refreshToken);
    res.json({ tokens });
  } catch (error) {
    next(error);
  }
});

router.get('/me', authenticate, async (req: AuthRequest, res, next) => {
  try {
    res.json({ user: req.user });
  } catch (error) {
    next(error);
  }
});

export default router;
