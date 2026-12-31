import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { z } from 'zod';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'myday-store.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

// Ensure data directory exists safely within workspace
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const OWNER_EMAIL = (process.env.OWNER_EMAIL || 'octaviopalanca28@gmail.com').trim().toLowerCase();

interface StoredUser {
  id: string;
  name: string;
  email: string;
  roleTitle: string;
  role?: 'user' | 'admin';
  suspended?: boolean;
  passwordHash: string;
  passwordSalt: string;
  theme: 'light' | 'dark';
  visualProfile?: 'male' | 'female' | 'balanced';
  wakeTime: string;
  sleepTime: string;
  dailyReadingGoal: number;
  monthlyBudget: number;
  currency: string;
  notificationsEnabled: boolean;
  defaultLeadMinutes: number;
  alarmSoundEnabled: boolean;
  defaultAlarmTone?: string;
  createdAt: string;
}

interface AppConfig {
  announcementEnabled: boolean;
  announcementTitle: string;
  announcementMessage: string;
  announcementType: 'info' | 'destaque' | 'alerta';
  maintenanceMode: boolean;
  maintenanceMessage: string;
  allowNewRegistrations: boolean;
  welcomeMessage: string;
  updatedAt?: string;
}

interface AuditLogEntry {
  id: string;
  action: string;
  actorEmail: string;
  details: string;
  createdAt: string;
}

interface StoreShape {
  users: StoredUser[];
  userData: Record<string, Record<string, unknown>>;
  appConfig?: AppConfig;
  auditLogs?: AuditLogEntry[];
}

function defaultAppConfig(): AppConfig {
  return {
    announcementEnabled: false,
    announcementTitle: '',
    announcementMessage: '',
    announcementType: 'info',
    maintenanceMode: false,
    maintenanceMessage: 'O MYDAY está em manutenção rápida para melhorias. Volta em breve.',
    allowNewRegistrations: true,
    welcomeMessage: '',
    updatedAt: new Date().toISOString(),
  };
}

function isOwnerEmail(email: string): boolean {
  return email.trim().toLowerCase() === OWNER_EMAIL;
}

function emptyUserData(): Record<string, unknown> {
  return {
    activities: [],
    books: [],
    videos: [],
    goals: [],
    habits: [],
    finances: [],
    financeCategories: ['Alimentação', 'Habitação', 'Transporte', 'Saúde', 'Educação', 'Lazer', 'Salário', 'Negócios', 'Investimentos', 'Outros'],
    videoPlaylists: ['Aprendizagem', 'Produtividade', 'Saúde & Treino', 'Desenvolvimento Pessoal'],
    journal: [],
    assistantHistory: [],
  };
}

function loadStore(): StoreShape {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return { users: [], userData: {}, appConfig: defaultAppConfig(), auditLogs: [] };
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as StoreShape;
    if (!parsed || !Array.isArray(parsed.users) || typeof parsed.userData !== 'object') {
      return { users: [], userData: {}, appConfig: defaultAppConfig(), auditLogs: [] };
    }
    if (!parsed.appConfig) parsed.appConfig = defaultAppConfig();
    if (!Array.isArray(parsed.auditLogs)) parsed.auditLogs = [];
    return parsed;
  } catch (err) {
    console.error('Failed to read store:', err);
    return { users: [], userData: {}, appConfig: defaultAppConfig(), auditLogs: [] };
  }
}

function saveStore(store: StoreShape): void {
  const safePath = path.resolve(STORE_PATH);
  if (!safePath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path');
  }
  const tmpPath = path.resolve(DATA_DIR, `.myday-store.${crypto.randomUUID()}.tmp`);
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf-8');
  fs.renameSync(tmpPath, safePath);
}

const store: StoreShape = loadStore();
const revokedTokens = new Set<string>();

function addAuditLog(action: string, actorEmail: string, details: string): void {
  if (!Array.isArray(store.auditLogs)) store.auditLogs = [];
  store.auditLogs.unshift({
    id: crypto.randomUUID(),
    action,
    actorEmail,
    details,
    createdAt: new Date().toISOString(),
  });
  if (store.auditLogs.length > 200) {
    store.auditLogs = store.auditLogs.slice(0, 200);
  }
}

function ensureAppConfig(): AppConfig {
  if (!store.appConfig) {
    store.appConfig = defaultAppConfig();
  }
  return store.appConfig;
}

// Promote designated owner account on boot while keeping existing credentials completely untouched
{
  const owner = store.users.find((u) => isOwnerEmail(u.email));
  if (owner && (owner.role !== 'admin' || owner.suspended)) {
    owner.role = 'admin';
    owner.suspended = false;
    addAuditLog('owner_verified', owner.email, 'Conta designada como Proprietário e Administrador do MYDAY.');
    saveStore(store);
  }
}

function sanitizeUser(u: StoredUser) {
  const isOwner = isOwnerEmail(u.email);
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    roleTitle: u.roleTitle,
    role: isOwner ? 'admin' : u.role || 'user',
    isOwner,
    suspended: isOwner ? false : Boolean(u.suspended),
    theme: u.theme,
    visualProfile: u.visualProfile || 'balanced',
    wakeTime: u.wakeTime,
    sleepTime: u.sleepTime,
    dailyReadingGoal: u.dailyReadingGoal,
    monthlyBudget: u.monthlyBudget,
    currency: u.currency,
    notificationsEnabled: u.notificationsEnabled,
    defaultLeadMinutes: u.defaultLeadMinutes,
    alarmSoundEnabled: u.alarmSoundEnabled,
    defaultAlarmTone: u.defaultAlarmTone || 'amanhecer',
    createdAt: u.createdAt,
  };
}

function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash, salt: actualSalt };
}

function verifyPassword(password: string, storedHash: string, salt: string): boolean {
  const { hash } = hashPassword(password, salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function signToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, iat: Date.now(), exp: Date.now() + 1000 * 60 * 60 * 24 * 14, jti: crypto.randomUUID() }),
    'utf-8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): string | null {
  if (!token || revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as { uid?: string; exp?: number };
    if (!decoded.uid || typeof decoded.exp !== 'number' || Date.now() > decoded.exp) {
      return null;
    }
    return decoded.uid;
  } catch {
    return null;
  }
}

interface AuthRequest extends Request {
  userId?: string;
  authToken?: string;
}

function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(header);
  const token = match ? match[1].trim() : '';
  const userId = verifyToken(token);
  if (!userId) {
    res.status(401).json({ error: 'Sessão inválida ou expirada. Inicia sessão novamente.' });
    return;
  }
  const user = store.users.find((u) => u.id === userId);
  if (!user) {
    res.status(401).json({ error: 'Conta não encontrada.' });
    return;
  }
  if (user.suspended && !isOwnerEmail(user.email)) {
    res.status(403).json({ error: 'Esta conta foi suspensa pelo administrador da aplicação.' });
    return;
  }
  req.userId = userId;
  req.authToken = token;
  next();
}

function requireAdmin(req: AuthRequest, res: Response, next: NextFunction): void {
  const user = store.users.find((u) => u.id === req.userId);
  if (!user || (!isOwnerEmail(user.email) && user.role !== 'admin')) {
    res.status(403).json({ error: 'Acesso reservado ao administrador do MYDAY.' });
    return;
  }
  next();
}

function ensureUserData(userId: string): Record<string, unknown> {
  if (!store.userData[userId]) {
    store.userData[userId] = emptyUserData();
  }
  return store.userData[userId];
}

// Allowed collection keys for generic CRUD sync
const COLLECTION_KEYS = new Set([
  'activities',
  'books',
  'videos',
  'goals',
  'habits',
  'finances',
  'financeCategories',
  'videoPlaylists',
  'journal',
  'assistantHistory',
]);

// Validation schemas
const registerSchema = z.object({
  name: z.string().trim().min(2, 'O nome deve ter pelo menos 2 caracteres.').max(80),
  email: z.string().trim().email('Introduz um e-mail válido.').max(120),
  password: z.string().min(6, 'A palavra-passe deve ter pelo menos 6 caracteres.').max(128),
  roleTitle: z.string().trim().max(80).optional(),
  visualProfile: z.enum(['male', 'female', 'balanced']).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email('Introduz um e-mail válido.'),
  password: z.string().min(1, 'Introduz a palavra-passe.'),
});

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  roleTitle: z.string().trim().max(80).optional(),
  theme: z.enum(['light', 'dark']).optional(),
  visualProfile: z.enum(['male', 'female', 'balanced']).optional(),
  wakeTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  sleepTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  dailyReadingGoal: z.number().int().min(1).max(500).optional(),
  monthlyBudget: z.number().min(0).max(10000000).optional(),
  currency: z.string().trim().min(1).max(10).optional(),
  notificationsEnabled: z.boolean().optional(),
  defaultLeadMinutes: z.number().int().min(0).max(180).optional(),
  alarmSoundEnabled: z.boolean().optional(),
  defaultAlarmTone: z.string().trim().max(120).optional(),
});

const appConfigUpdateSchema = z.object({
  announcementEnabled: z.boolean().optional(),
  announcementTitle: z.string().trim().max(120).optional(),
  announcementMessage: z.string().trim().max(600).optional(),
  announcementType: z.enum(['info', 'destaque', 'alerta']).optional(),
  maintenanceMode: z.boolean().optional(),
  maintenanceMessage: z.string().trim().max(400).optional(),
  allowNewRegistrations: z.boolean().optional(),
  welcomeMessage: z.string().trim().max(300).optional(),
});

const assistantSchema = z.object({
  prompt: z.string().trim().min(1).max(1500),
  todayDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  currentTime: z.string().regex(/^\d{2}:\d{2}$/),
  contextSummary: z.object({
    activities: z.array(z.unknown()).max(80),
    goals: z.array(z.unknown()).max(40),
    habits: z.array(z.unknown()).max(40),
    books: z.array(z.unknown()).max(30),
    wakeTime: z.string().optional(),
    sleepTime: z.string().optional(),
  }),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(1500),
      })
    )
    .max(12)
    .optional(),
});

const ALLOWED_IMAGE_PROTOCOLS = new Set(['https:', 'http:']);

function isSafeHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return ALLOWED_IMAGE_PROTOCOLS.has(u.protocol);
  } catch {
    return false;
  }
}

function extractYouTubeVideoId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.toLowerCase();
    const allowedHosts = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'www.youtu.be']);
    if (!allowedHosts.has(host)) return null;

    let id = '';
    if (host.endsWith('youtu.be')) {
      id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
    } else if (parsed.pathname === '/watch') {
      id = parsed.searchParams.get('v') || '';
    } else if (parsed.pathname.startsWith('/shorts/') || parsed.pathname.startsWith('/embed/') || parsed.pathname.startsWith('/live/')) {
      id = parsed.pathname.split('/')[2] || '';
    }

    if (!/^[a-zA-Z0-9_-]{11}$/.test(id)) return null;
    return id;
  } catch {
    return null;
  }
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '5mb' }));

  // Public non-sensitive app configuration (announcements, registration lock, maintenance banner)
  app.get('/api/app-config', (_req: Request, res: Response) => {
    res.json(ensureAppConfig());
  });

  // Auth routes
  app.post('/api/auth/register', (req: Request, res: Response) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
      return;
    }
    const emailLower = parsed.data.email.toLowerCase();
    const cfg = ensureAppConfig();
    if (!cfg.allowNewRegistrations && !isOwnerEmail(emailLower)) {
      res.status(403).json({ error: 'Os novos registos estão temporariamente suspensos pelo administrador.' });
      return;
    }
    if (store.users.some((u) => u.email.toLowerCase() === emailLower)) {
      res.status(409).json({ error: 'Já existe uma conta registada com este e-mail.' });
      return;
    }
    const { hash, salt } = hashPassword(parsed.data.password);
    const newUser: StoredUser = {
      id: crypto.randomUUID(),
      name: parsed.data.name,
      email: emailLower,
      roleTitle: parsed.data.roleTitle || '',
      role: isOwnerEmail(emailLower) ? 'admin' : 'user',
      suspended: false,
      passwordHash: hash,
      passwordSalt: salt,
      theme: 'light',
      visualProfile: parsed.data.visualProfile || 'balanced',
      wakeTime: '07:00',
      sleepTime: '23:00',
      dailyReadingGoal: 20,
      monthlyBudget: 1500,
      currency: 'EUR',
      notificationsEnabled: false,
      defaultLeadMinutes: 10,
      alarmSoundEnabled: true,
      defaultAlarmTone: 'amanhecer',
      createdAt: new Date().toISOString(),
    };
    store.users.push(newUser);
    store.userData[newUser.id] = emptyUserData();
    addAuditLog('user_registered', newUser.email, `Nova conta criada: ${newUser.name}`);
    saveStore(store);

    const token = signToken(newUser.id);
    res.status(201).json({
      token,
      user: sanitizeUser(newUser),
      data: ensureUserData(newUser.id),
    });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Credenciais inválidas.' });
      return;
    }
    const emailLower = parsed.data.email.toLowerCase();
    const user = store.users.find((u) => u.email.toLowerCase() === emailLower);
    if (!user || !verifyPassword(parsed.data.password, user.passwordHash, user.passwordSalt)) {
      res.status(401).json({ error: 'E-mail ou palavra-passe incorretos.' });
      return;
    }
    if (user.suspended && !isOwnerEmail(user.email)) {
      res.status(403).json({ error: 'Esta conta foi suspensa pelo administrador da aplicação.' });
      return;
    }
    if (isOwnerEmail(user.email) && user.role !== 'admin') {
      user.role = 'admin';
    }
    addAuditLog('user_login', user.email, `Sessão iniciada (${user.name})`);
    saveStore(store);
    const token = signToken(user.id);
    res.json({
      token,
      user: sanitizeUser(user),
      data: ensureUserData(user.id),
    });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthRequest, res: Response) => {
    const user = store.users.find((u) => u.id === req.userId);
    if (!user) {
      res.status(404).json({ error: 'Utilizador não encontrado.' });
      return;
    }
    res.json({
      user: sanitizeUser(user),
      data: ensureUserData(user.id),
    });
  });

  app.put('/api/auth/profile', requireAuth, (req: AuthRequest, res: Response) => {
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Dados de perfil inválidos.' });
      return;
    }
    const user = store.users.find((u) => u.id === req.userId);
    if (!user) {
      res.status(404).json({ error: 'Utilizador não encontrado.' });
      return;
    }
    Object.assign(user, parsed.data);
    saveStore(store);
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthRequest, res: Response) => {
    if (req.authToken) {
      revokedTokens.add(req.authToken);
    }
    res.json({ ok: true });
  });

  // Delete own account permanently (owner account is protected)
  app.delete('/api/auth/account', requireAuth, (req: AuthRequest, res: Response) => {
    const uid = req.userId!;
    const target = store.users.find((u) => u.id === uid);
    if (target && isOwnerEmail(target.email)) {
      res.status(403).json({ error: 'A conta principal de proprietário não pode ser eliminada por aqui.' });
      return;
    }
    store.users = store.users.filter((u) => u.id !== uid);
    delete store.userData[uid];
    if (req.authToken) revokedTokens.add(req.authToken);
    if (target) addAuditLog('user_self_deleted', target.email, `Conta eliminada pelo próprio utilizador.`);
    saveStore(store);
    res.json({ ok: true });
  });

  // Admin & Owner Control Panel Routes (strictly server-side RBAC)
  app.get('/api/admin/overview', requireAuth, requireAdmin, (_req: AuthRequest, res: Response) => {
    const arrLen = (v: unknown) => (Array.isArray(v) ? v.length : 0);
    let totalActivities = 0;
    let totalCompleted = 0;
    let totalBooks = 0;
    let totalVideos = 0;
    let totalGoals = 0;
    let totalHabits = 0;
    let totalFinances = 0;
    let totalJournal = 0;

    const users = store.users.map((u) => {
      const ud = (store.userData[u.id] || {}) as Record<string, unknown>;
      const acts = Array.isArray(ud.activities) ? ud.activities : [];
      const completed = acts.filter((a) => Boolean((a as { completed?: boolean })?.completed)).length;
      const books = arrLen(ud.books);
      const videos = arrLen(ud.videos);
      const goals = arrLen(ud.goals);
      const habits = arrLen(ud.habits);
      const finances = arrLen(ud.finances);
      const journal = arrLen(ud.journal);

      totalActivities += acts.length;
      totalCompleted += completed;
      totalBooks += books;
      totalVideos += videos;
      totalGoals += goals;
      totalHabits += habits;
      totalFinances += finances;
      totalJournal += journal;

      const isOwner = isOwnerEmail(u.email);
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        role: isOwner ? 'admin' : u.role || 'user',
        isOwner,
        suspended: isOwner ? false : Boolean(u.suspended),
        visualProfile: u.visualProfile || 'balanced',
        createdAt: u.createdAt,
        stats: {
          activities: acts.length,
          completedActivities: completed,
          books,
          videos,
          goals,
          habits,
          finances,
          journal,
        },
      };
    });

    const activeUsers = users.filter((u) => !u.suspended).length;
    const suspendedUsers = users.length - activeUsers;
    const admins = users.filter((u) => u.role === 'admin').length;

    res.json({
      totals: {
        users: users.length,
        activeUsers,
        suspendedUsers,
        admins,
        activities: totalActivities,
        completedActivities: totalCompleted,
        books: totalBooks,
        videos: totalVideos,
        goals: totalGoals,
        habits: totalHabits,
        finances: totalFinances,
        journal: totalJournal,
      },
      users,
      appConfig: ensureAppConfig(),
      auditLogs: (store.auditLogs || []).slice(0, 80),
    });
  });

  app.put('/api/admin/users/:id/status', requireAuth, requireAdmin, (req: AuthRequest, res: Response) => {
    const actor = store.users.find((u) => u.id === req.userId)!;
    const target = store.users.find((u) => u.id === String(req.params.id));
    if (!target) {
      res.status(404).json({ error: 'Utilizador não encontrado.' });
      return;
    }
    if (isOwnerEmail(target.email)) {
      res.status(403).json({ error: 'Não é possível suspender a conta do proprietário.' });
      return;
    }
    const suspended = Boolean(req.body?.suspended);
    target.suspended = suspended;
    addAuditLog(
      suspended ? 'user_suspended' : 'user_reactivated',
      actor.email,
      `${suspended ? 'Suspendeu' : 'Reativou'} a conta ${target.email}`
    );
    saveStore(store);
    res.json({ ok: true, user: sanitizeUser(target) });
  });

  app.put('/api/admin/users/:id/role', requireAuth, requireAdmin, (req: AuthRequest, res: Response) => {
    const actor = store.users.find((u) => u.id === req.userId)!;
    const target = store.users.find((u) => u.id === String(req.params.id));
    if (!target) {
      res.status(404).json({ error: 'Utilizador não encontrado.' });
      return;
    }
    if (isOwnerEmail(target.email)) {
      res.status(403).json({ error: 'Não é possível alterar o papel do proprietário.' });
      return;
    }
    const role = req.body?.role === 'admin' ? 'admin' : req.body?.role === 'user' ? 'user' : null;
    if (!role) {
      res.status(400).json({ error: 'Papel inválido.' });
      return;
    }
    target.role = role;
    addAuditLog('user_role_changed', actor.email, `Alterou papel de ${target.email} para ${role}`);
    saveStore(store);
    res.json({ ok: true, user: sanitizeUser(target) });
  });

  app.delete('/api/admin/users/:id', requireAuth, requireAdmin, (req: AuthRequest, res: Response) => {
    const actor = store.users.find((u) => u.id === req.userId)!;
    const target = store.users.find((u) => u.id === String(req.params.id));
    if (!target) {
      res.status(404).json({ error: 'Utilizador não encontrado.' });
      return;
    }
    if (isOwnerEmail(target.email)) {
      res.status(403).json({ error: 'Não é possível eliminar a conta do proprietário.' });
      return;
    }
    store.users = store.users.filter((u) => u.id !== target.id);
    delete store.userData[target.id];
    addAuditLog('user_deleted', actor.email, `Eliminou permanentemente a conta ${target.email}`);
    saveStore(store);
    res.json({ ok: true });
  });

  app.put('/api/admin/config', requireAuth, requireAdmin, (req: AuthRequest, res: Response) => {
    const parsed = appConfigUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Definições globais inválidas.' });
      return;
    }
    const actor = store.users.find((u) => u.id === req.userId)!;
    const cfg = ensureAppConfig();
    Object.assign(cfg, parsed.data, { updatedAt: new Date().toISOString() });
    addAuditLog('config_updated', actor.email, 'Atualizou as definições globais do MYDAY.');
    saveStore(store);
    res.json({ ok: true, appConfig: cfg });
  });

  // Get all user data
  app.get('/api/data', requireAuth, (req: AuthRequest, res: Response) => {
    res.json({ data: ensureUserData(req.userId!) });
  });

  // Save a specific collection array for the authenticated user
  app.put('/api/data/:collection', requireAuth, (req: AuthRequest, res: Response) => {
    const collection = String(req.params.collection || '');
    if (!COLLECTION_KEYS.has(collection)) {
      res.status(400).json({ error: 'Coleção inválida.' });
      return;
    }
    if (!Array.isArray(req.body?.items)) {
      res.status(400).json({ error: 'Formato inválido: espera-se uma lista de itens.' });
      return;
    }
    if (req.body.items.length > 2000) {
      res.status(400).json({ error: 'Limite de itens excedido.' });
      return;
    }
    const data = ensureUserData(req.userId!);
    data[collection] = req.body.items;
    saveStore(store);
    res.json({ ok: true, count: req.body.items.length });
  });

  // Import backup JSON
  app.post('/api/data/import', requireAuth, (req: AuthRequest, res: Response) => {
    const incoming = req.body?.data;
    if (!incoming || typeof incoming !== 'object') {
      res.status(400).json({ error: 'Ficheiro de cópia de segurança inválido.' });
      return;
    }
    const data = ensureUserData(req.userId!);
    for (const key of COLLECTION_KEYS) {
      if (Array.isArray(incoming[key]) && incoming[key].length <= 2000) {
        data[key] = incoming[key];
      }
    }
    saveStore(store);
    res.json({ ok: true, data });
  });

  // Proxy: Book search via Open Library API
  app.get('/api/books/search', requireAuth, async (req: AuthRequest, res: Response) => {
    const q = String(req.query.q || '').trim();
    if (q.length < 2 || q.length > 120) {
      res.status(400).json({ error: 'Escreve pelo menos 2 caracteres para pesquisar.' });
      return;
    }
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const url = new URL('https://openlibrary.org/search.json');
      url.searchParams.set('q', q);
      url.searchParams.set('limit', '12');
      url.searchParams.set('fields', 'key,title,author_name,cover_i,number_of_pages_median,first_publish_year,subject');
      const response = await fetch(url.toString(), {
        signal: controller.signal,
        headers: { 'User-Agent': 'MYDAY-Personal-Library/1.0' },
      });
      clearTimeout(timeout);
      if (!response.ok) {
        res.status(502).json({ error: 'Não foi possível contactar o catálogo de livros.' });
        return;
      }
      const json = (await response.json()) as {
        docs?: Array<{
          key?: string;
          title?: string;
          author_name?: string[];
          cover_i?: number;
          number_of_pages_median?: number;
          first_publish_year?: number;
          subject?: string[];
        }>;
      };
      const results = (json.docs || [])
        .filter((d) => d.title)
        .map((d) => ({
          externalKey: d.key || crypto.randomUUID(),
          title: String(d.title || '').slice(0, 180),
          author: Array.isArray(d.author_name) ? d.author_name.slice(0, 2).join(', ') : 'Autor desconhecido',
          coverUrl: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : '',
          totalPages: typeof d.number_of_pages_median === 'number' && d.number_of_pages_median > 0 ? d.number_of_pages_median : 250,
          year: d.first_publish_year || null,
          description: Array.isArray(d.subject) ? d.subject.slice(0, 4).join(' · ') : '',
        }));
      res.json({ results });
    } catch (err) {
      console.error('Book search error:', err);
      res.status(502).json({ error: 'A pesquisa de livros expirou ou falhou. Tenta novamente ou adiciona manualmente.' });
    }
  });

  // Proxy: YouTube metadata via oEmbed
  app.get('/api/youtube/metadata', requireAuth, async (req: AuthRequest, res: Response) => {
    const rawUrl = String(req.query.url || '').trim();
    const videoId = extractYouTubeVideoId(rawUrl);
    if (!videoId) {
      res.status(400).json({ error: 'Introduz um URL válido do YouTube (ex: youtube.com/watch?v=... ou youtu.be/...).' });
      return;
    }
    const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;
    const fallbackThumb = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 7000);
      const oembedUrl = new URL('https://www.youtube.com/oembed');
      oembedUrl.searchParams.set('url', canonicalUrl);
      oembedUrl.searchParams.set('format', 'json');
      const response = await fetch(oembedUrl.toString(), { signal: controller.signal });
      clearTimeout(timeout);
      if (!response.ok) {
        res.json({
          videoId,
          url: canonicalUrl,
          title: `Vídeo do YouTube (${videoId})`,
          channel: 'YouTube',
          thumbnailUrl: fallbackThumb,
        });
        return;
      }
      const data = (await response.json()) as { title?: string; author_name?: string; thumbnail_url?: string };
      res.json({
        videoId,
        url: canonicalUrl,
        title: String(data.title || `Vídeo ${videoId}`).slice(0, 200),
        channel: String(data.author_name || 'YouTube').slice(0, 120),
        thumbnailUrl: data.thumbnail_url && isSafeHttpUrl(data.thumbnail_url) ? data.thumbnail_url : fallbackThumb,
      });
    } catch {
      res.json({
        videoId,
        url: canonicalUrl,
        title: `Vídeo do YouTube (${videoId})`,
        channel: 'YouTube',
        thumbnailUrl: fallbackThumb,
      });
    }
  });

  // Real Gemini AI Productivity Assistant
  app.post('/api/assistant', requireAuth, async (req: AuthRequest, res: Response) => {
    const parsed = assistantSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Pedido inválido para o assistente.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'A chave GEMINI_API_KEY não está configurada no servidor. Configura-a nas Definições > Secrets para ativar o assistente inteligente.',
      });
      return;
    }

    const { prompt, todayDate, currentTime, contextSummary, history } = parsed.data;
    const systemInstruction = `És o Assistente Inteligente do MYDAY, uma aplicação pessoal de produtividade e desenvolvimento humano (slogan: "Organiza o teu tempo. Desenvolve a tua vida.").
Respondes sempre em português natural, claro, direto, objetivo e sem clichés, sem emojis em excesso e sem linguagem infantil.
O teu papel é ajudar o utilizador a:
- Organizar o dia e distribuir tarefas pelos horários livres.
- Identificar prioridades reais com base nos seus objetivos.
- Sugerir melhorias práticas na rotina.
- Analisar produtividade com rigor a partir dos dados reais fornecidos.
- Preparar o planeamento do dia seguinte.

REGRA FUNDAMENTAL: Nunca afirmas que já alteraste a rotina. Propões sempre sugestões estruturadas no campo "suggestions" para que o utilizador decida se quer aplicar ou não. Se o pedido não pedir criação de atividades/blocos horários, devolve "suggestions": [].
As categorias permitidas são: "mental", "fisico", "espiritual", "profissional", "pessoal".
As prioridades permitidas são: "alta", "media", "baixa".
Usa datas no formato YYYY-MM-DD (hoje é ${todayDate}, hora atual ${currentTime}) e horas no formato HH:MM.`;

    const contextText = JSON.stringify({
      dataAtual: todayDate,
      horaAtual: currentTime,
      horarioRotina: { acordar: contextSummary.wakeTime || '07:00', dormir: contextSummary.sleepTime || '23:00' },
      atividades: contextSummary.activities,
      objetivos: contextSummary.goals,
      habitos: contextSummary.habits,
      livros: contextSummary.books,
    });

    const recentHistory = (history || [])
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'Utilizador' : 'Assistente'}: ${m.text}`)
      .join('\n');

    const fullPrompt = `Contexto real atual do utilizador (JSON):\n${contextText}\n\n${
      recentHistory ? `Histórico recente da conversa:\n${recentHistory}\n\n` : ''
    }Pedido atual do utilizador:\n${prompt}`;

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: fullPrompt,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reply: {
                type: 'string',
                description: 'Resposta clara, prática e objetiva em português para o utilizador.',
              },
              suggestions: {
                type: 'array',
                description: 'Lista opcional de atividades sugeridas para o utilizador aprovar manualmente.',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    date: { type: 'string' },
                    startTime: { type: 'string' },
                    endTime: { type: 'string' },
                    category: { type: 'string' },
                    priority: { type: 'string' },
                    description: { type: 'string' },
                  },
                  required: ['title', 'date', 'startTime', 'endTime', 'category', 'priority', 'description'],
                },
              },
            },
            required: ['reply', 'suggestions'],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'O assistente não devolveu resposta. Tenta reformular o pedido.' });
        return;
      }

      const parsedJson = JSON.parse(rawText) as {
        reply?: string;
        suggestions?: Array<Record<string, unknown>>;
      };

      const validCategories = new Set(['mental', 'fisico', 'espiritual', 'profissional', 'pessoal']);
      const validPriorities = new Set(['alta', 'media', 'baixa']);

      const cleanSuggestions = Array.isArray(parsedJson.suggestions)
        ? parsedJson.suggestions.slice(0, 8).map((s) => ({
            title: String(s.title || 'Atividade sugerida').slice(0, 120),
            date: /^\d{4}-\d{2}-\d{2}$/.test(String(s.date || '')) ? String(s.date) : todayDate,
            startTime: /^\d{2}:\d{2}$/.test(String(s.startTime || '')) ? String(s.startTime) : '09:00',
            endTime: /^\d{2}:\d{2}$/.test(String(s.endTime || '')) ? String(s.endTime) : '10:00',
            category: validCategories.has(String(s.category || '')) ? String(s.category) : 'pessoal',
            priority: validPriorities.has(String(s.priority || '')) ? String(s.priority) : 'media',
            description: String(s.description || '').slice(0, 300),
          }))
        : [];

      res.json({
        reply: String(parsedJson.reply || '').trim(),
        suggestions: cleanSuggestions,
      });
    } catch (err) {
      console.error('Gemini assistant error:', err);
      const msg = err instanceof Error ? err.message : 'Erro ao comunicar com o assistente.';
      res.status(502).json({
        error: msg.includes('API_KEY') || msg.includes('403')
          ? 'Verifica a chave GEMINI_API_KEY em Definições > Secrets.'
          : 'Não foi possível obter resposta do assistente inteligente neste momento.',
      });
    }
  });

  // Unknown API route handler
  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Endpoint não encontrado.' });
  });

  // Vite dev middleware or static prod serving
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MYDAY server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
