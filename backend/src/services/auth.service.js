import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/db.js';
import { config } from '../config/env.js';

const SALT_ROUNDS = 10;

export const authService = {
  /**
   * Generate JWT Token for user.
   * @param {{ id: string, email: string }} user
   * @returns {string}
   */
  signToken(user) {
    return jwt.sign(
      { id: user.id, email: user.email },
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn }
    );
  },

  /**
   * Verify JWT Token.
   * @param {string} token
   * @returns {object|null}
   */
  verifyToken(token) {
    try {
      return jwt.verify(token, config.jwtSecret);
    } catch {
      return null;
    }
  },

  /**
   * Register a new user.
   * @param {{ email: string, password: string }}
   */
  async register({ email, password }) {
    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      const error = new Error('An account with this email already exists.');
      error.statusCode = 409;
      error.code = 'EMAIL_ALREADY_EXISTS';
      throw error;
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
      },
      select: {
        id: true,
        email: true,
        createdAt: true,
      },
    });

    const token = this.signToken(user);

    return { user, token };
  },

  /**
   * Authenticate user with email and password.
   * @param {{ email: string, password: string }}
   */
  async login({ email, password }) {
    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      const error = new Error('Invalid email or password.');
      error.statusCode = 401;
      error.code = 'INVALID_CREDENTIALS';
      throw error;
    }

    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
      const error = new Error('Invalid email or password.');
      error.statusCode = 401;
      error.code = 'INVALID_CREDENTIALS';
      throw error;
    }

    const safeUser = {
      id: user.id,
      email: user.email,
      createdAt: user.createdAt,
    };

    const token = this.signToken(safeUser);

    return { user: safeUser, token };
  },

  /**
   * Fetch user by ID (safe view).
   * @param {string} id
   */
  async getUserById(id) {
    return prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        createdAt: true,
      },
    });
  },
};

export default authService;
