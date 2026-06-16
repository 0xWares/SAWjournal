import { Request, Response } from 'express';
import { User } from '../models';
import { generateTokens, verifyRefreshToken, getRefreshCookieOptions } from '../utils/jwt';
import { AppError } from '../middlewares/errorHandler';
import { registerSchema, loginSchema, updateProfileSchema, changePasswordSchema, deleteAccountSchema } from '../validators/auth';

// ─── POST /api/auth/register ─────────────────────────────────────────────

export const register = async (req: Request, res: Response): Promise<void> => {
  const validation = registerSchema.safeParse(req.body);
  if (!validation.success) {
    res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: validation.error.flatten().fieldErrors,
    });
    return;
  }

  const { fullName, email, password, timezone, preferredCurrency } = validation.data;

  // Check for duplicate
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    res.status(409).json({
      success: false,
      error: 'An account with this email already exists',
    });
    return;
  }

  // Create user (password hashed by pre-save hook)
  const user = await User.create({
    fullName,
    email,
    passwordHash: password,
    timezone: timezone || 'America/New_York',
    preferredCurrency: preferredCurrency || 'USD',
  });

  // Generate tokens
  const tokens = generateTokens({ userId: user._id.toString(), email: user.email });

  // Store refresh token
  user.refreshToken = tokens.refreshToken;
  await user.save();

  // Set refresh token in HTTP-only cookie
  res.cookie('refreshToken', tokens.refreshToken, getRefreshCookieOptions());

  res.status(201).json({
    success: true,
    data: {
      user: user.toJSON(),
      accessToken: tokens.accessToken,
    },
    message: 'Registration successful',
  });
};

// ─── POST /api/auth/login ────────────────────────────────────────────────

export const login = async (req: Request, res: Response): Promise<void> => {
  const validation = loginSchema.safeParse(req.body);
  if (!validation.success) {
    res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: validation.error.flatten().fieldErrors,
    });
    return;
  }

  const { email, password } = validation.data;

  // Find user
  const user = await User.findOne({ email });
  if (!user) {
    res.status(401).json({
      success: false,
      error: 'Invalid email or password',
    });
    return;
  }

  // Compare password
  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    res.status(401).json({
      success: false,
      error: 'Invalid email or password',
    });
    return;
  }

  // Generate tokens
  const tokens = generateTokens({ userId: user._id.toString(), email: user.email });

  // Store refresh token
  user.refreshToken = tokens.refreshToken;
  await user.save();

  // Set refresh token in HTTP-only cookie
  res.cookie('refreshToken', tokens.refreshToken, getRefreshCookieOptions());

  res.json({
    success: true,
    data: {
      user: user.toJSON(),
      accessToken: tokens.accessToken,
    },
    message: 'Login successful',
  });
};

// ─── POST /api/auth/logout ───────────────────────────────────────────────

export const logout = async (req: Request, res: Response): Promise<void> => {
  const refreshToken = req.cookies?.refreshToken;

  if (refreshToken) {
    // Remove refresh token from DB
    await User.findOneAndUpdate(
      { refreshToken },
      { refreshToken: null }
    );
  }

  // Clear cookie
  res.clearCookie('refreshToken', {
    httpOnly: true,
    path: '/api/auth',
  });

  res.json({
    success: true,
    message: 'Logged out successfully',
  });
};

// ─── POST /api/auth/refresh ──────────────────────────────────────────────

export const refresh = async (req: Request, res: Response): Promise<void> => {
  const refreshToken = req.cookies?.refreshToken;

  if (!refreshToken) {
    res.status(401).json({
      success: false,
      error: 'No refresh token provided',
    });
    return;
  }

  try {
    const decoded = verifyRefreshToken(refreshToken);

    // Find user with this refresh token
    const user = await User.findOne({
      _id: decoded.userId,
      refreshToken,
    });

    if (!user) {
      res.status(401).json({
        success: false,
        error: 'Invalid refresh token',
      });
      return;
    }

    // Generate new tokens
    const tokens = generateTokens({ userId: user._id.toString(), email: user.email });

    // Update refresh token
    user.refreshToken = tokens.refreshToken;
    await user.save();

    // Set new cookie
    res.cookie('refreshToken', tokens.refreshToken, getRefreshCookieOptions());

    res.json({
      success: true,
      data: {
        user: user.toJSON(),
        accessToken: tokens.accessToken,
      },
    });
  } catch (error) {
    res.status(401).json({
      success: false,
      error: 'Invalid or expired refresh token',
    });
  }
};

// ─── GET /api/auth/me ────────────────────────────────────────────────────

export const getMe = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.user?.userId).select('-passwordHash -refreshToken');

    if (!user) {
      res.status(404).json({
        success: false,
        error: 'User not found',
      });
      return;
    }

    res.json({
      success: true,
      data: user.toJSON(),
    });
  } catch (error) {
    console.error('getMe error:', error);
    res.status(401).json({
      success: false,
      error: 'Authentication failed',
    });
  }
};

// ─── PATCH /api/auth/me ──────────────────────────────────────────────────

export const updateProfile = async (req: Request, res: Response): Promise<void> => {
  const validation = updateProfileSchema.safeParse(req.body);
  if (!validation.success) {
    res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: validation.error.flatten().fieldErrors,
    });
    return;
  }

  const user = await User.findByIdAndUpdate(
    req.user?.userId,
    { $set: validation.data },
    { new: true, runValidators: true }
  );

  if (!user) {
    res.status(404).json({
      success: false,
      error: 'User not found',
    });
    return;
  }

  res.json({
    success: true,
    data: user.toJSON(),
    message: 'Profile updated successfully',
  });
};

// ─── POST /api/auth/change-password ──────────────────────────────────────

export const changePassword = async (req: Request, res: Response): Promise<void> => {
  const validation = changePasswordSchema.safeParse(req.body);
  if (!validation.success) {
    res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: validation.error.flatten().fieldErrors,
    });
    return;
  }

  const user = await User.findById(req.user?.userId).select('+passwordHash');
  if (!user) {
    res.status(404).json({ success: false, error: 'User not found' });
    return;
  }

  const isMatch = await user.comparePassword(validation.data.currentPassword);
  if (!isMatch) {
    res.status(401).json({ success: false, error: 'Current password is incorrect' });
    return;
  }

  user.passwordHash = validation.data.newPassword;
  await user.save();

  res.json({ success: true, message: 'Password changed successfully' });
};

// ─── DELETE /api/auth/me ─────────────────────────────────────────────────

export const deleteAccount = async (req: Request, res: Response): Promise<void> => {
  const validation = deleteAccountSchema.safeParse(req.body);
  if (!validation.success) {
    res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: validation.error.flatten().fieldErrors,
    });
    return;
  }

  const user = await User.findById(req.user?.userId).select('+passwordHash');
  if (!user) {
    res.status(404).json({ success: false, error: 'User not found' });
    return;
  }

  const isMatch = await user.comparePassword(validation.data.password);
  if (!isMatch) {
    res.status(401).json({ success: false, error: 'Password is incorrect' });
    return;
  }

  await User.findByIdAndDelete(user._id);

  res.clearCookie('refreshToken', { httpOnly: true, path: '/api/auth' });
  res.json({ success: true, message: 'Account deleted successfully' });
};