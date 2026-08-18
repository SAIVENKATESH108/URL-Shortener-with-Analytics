import { authService } from '../services/auth.service.js';

export const authController = {
  /**
   * Register a new user account
   */
  async register(req, res, next) {
    try {
      const { email, password } = req.validatedBody;
      const { user, token } = await authService.register({ email, password });

      res.status(201).json({
        success: true,
        message: 'Account created successfully.',
        data: {
          user,
          token,
        },
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Login with email and password
   */
  async login(req, res, next) {
    try {
      const { email, password } = req.validatedBody;
      const { user, token } = await authService.login({ email, password });

      res.status(200).json({
        success: true,
        message: 'Logged in successfully.',
        data: {
          user,
          token,
        },
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Get current authenticated user profile
   */
  async me(req, res, next) {
    try {
      const user = await authService.getUserById(req.user.id);
      if (!user) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'USER_NOT_FOUND',
            message: 'User profile not found.',
          },
        });
      }

      res.status(200).json({
        success: true,
        data: {
          user,
        },
      });
    } catch (err) {
      next(err);
    }
  },
};

export default authController;
