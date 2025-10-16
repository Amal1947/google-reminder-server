// routes/api.ts
import { Router } from 'express';
import { User } from '../models/User';

const router = Router();

/**
 * Save or update user after OAuth on frontend (NextAuth).
 * Body example:
 * {
 *   googleId: '...',
 *   email: 'user@example.com',
 *   name: 'User',
 *   refreshToken: 'ya29....'
 * }
 */
router.post('/save-user', async (req, res) => {
  console.log(req,"request")
  try {
    const { googleId, email, name, refreshToken } = req.body;
    if (!googleId || !email || !refreshToken) return res.status(400).json({ error: 'Missing fields' });

    const up = await User.findOneAndUpdate(
      { googleId },
      { $set: { email, name, refreshToken } },
      { upsert: true, new: true }
    );
    res.json({ ok: true, user: up });
  } catch (err) {
    console.error('/save-user', err);
    res.status(500).json({ error: 'server error' });
  }
});

/**
 * Save / update phone number for a user
 * Body example:
 * { googleId: '...', phoneNumber: '+919876543210' }
 */
router.post('/save-phone', async (req, res) => {
  try {
    const { googleId, phoneNumber } = req.body;
    if (!googleId || !phoneNumber) return res.status(400).json({ error: 'Missing fields' });

    const user = await User.findOneAndUpdate({ googleId }, { $set: { phoneNumber } }, { new: true });
    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json({ ok: true, user });
  } catch (err) {
    console.error('/save-phone', err);
    res.status(500).json({ error: 'server error' });
  }
});

/**
 * For debugging: list users
 */
router.get('/users', async (_req, res) => {
  const users = await User.find().lean();
  res.json(users);
});  
    
export default router;