import fs from 'fs';
import path from 'path';
import { MongoClient, type Db } from 'mongodb';
import type { DatabaseSchema } from './types.ts';
import { buildSeedDatabase } from './seedData.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'edugenius-store.json');

const COLLECTIONS: Array<keyof DatabaseSchema> = [
  'users',
  'courses',
  'enrollments',
  'chapters',
  'topics',
  'learningMaterials',
  'quizzes',
  'questions',
  'quizAttempts',
  'learningProgress',
  'recommendations',
  'achievements',
  'notifications',
];

let memoryDb: DatabaseSchema | null = null;
let mongoClient: MongoClient | null = null;
let mongoDb: Db | null = null;
let activeMode: 'mongodb' | 'local-file' = 'local-file';
let activeDbName = 'edugenius-local';

export async function initDatabase(): Promise<void> {
  const uri = process.env.MONGODB_URI?.trim();
  const dbName = process.env.MONGODB_DB_NAME?.trim() || 'edugenius';

  if (uri) {
    try {
      mongoClient = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
      await mongoClient.connect();
      mongoDb = mongoClient.db(dbName);
      activeMode = 'mongodb';
      activeDbName = dbName;

      // Ensure key indexes for performance & uniqueness
      await mongoDb.collection('users').createIndex({ email: 1 }, { unique: true });
      await mongoDb.collection('courses').createIndex({ slug: 1 }, { unique: true });
      await mongoDb.collection('enrollments').createIndex({ userId: 1, courseId: 1 }, { unique: true });
      await mongoDb.collection('quizAttempts').createIndex({ userId: 1, submittedAt: -1 });
      await mongoDb.collection('learningProgress').createIndex({ userId: 1, topicId: 1 }, { unique: true });

      const userCount = await mongoDb.collection('users').countDocuments();
      if (userCount === 0) {
        const seed = buildSeedDatabase();
        for (const col of COLLECTIONS) {
          const docs = seed[col] as unknown as Array<Record<string, unknown>>;
          if (docs.length > 0) {
            await mongoDb.collection(col).insertMany(docs);
          }
        }
        memoryDb = seed;
      } else {
        memoryDb = await loadFromMongo();
      }
      console.log(`[db] Connected to MongoDB Atlas database "${dbName}"`);
      return;
    } catch (err) {
      console.warn('[db] MongoDB connection failed, falling back to local persistent JSON store:', err instanceof Error ? err.message : err);
      mongoClient = null;
      mongoDb = null;
      activeMode = 'local-file';
    }
  }

  // Persistent local JSON store for zero-config preview
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (fs.existsSync(STORE_FILE)) {
    try {
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
      const seed = buildSeedDatabase();
      memoryDb = {
        users: Array.isArray(parsed.users) ? parsed.users : seed.users,
        courses: Array.isArray(parsed.courses) ? parsed.courses : seed.courses,
        enrollments: Array.isArray(parsed.enrollments) ? parsed.enrollments : seed.enrollments,
        chapters: Array.isArray(parsed.chapters) ? parsed.chapters : seed.chapters,
        topics: Array.isArray(parsed.topics) ? parsed.topics : seed.topics,
        learningMaterials: Array.isArray(parsed.learningMaterials) ? parsed.learningMaterials : seed.learningMaterials,
        quizzes: Array.isArray(parsed.quizzes) ? parsed.quizzes : seed.quizzes,
        questions: Array.isArray(parsed.questions) ? parsed.questions : seed.questions,
        quizAttempts: Array.isArray(parsed.quizAttempts) ? parsed.quizAttempts : seed.quizAttempts,
        learningProgress: Array.isArray(parsed.learningProgress) ? parsed.learningProgress : seed.learningProgress,
        recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : seed.recommendations,
        achievements: Array.isArray(parsed.achievements) ? parsed.achievements : seed.achievements,
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : seed.notifications,
      };
      console.log('[db] Loaded persistent local store from data/edugenius-store.json');
      return;
    } catch {
      console.warn('[db] Local store unreadable, regenerating clean seed database');
    }
  }

  memoryDb = buildSeedDatabase();
  await persistLocal();
  console.log('[db] Initialized persistent local store with demonstration courses');
}

async function loadFromMongo(): Promise<DatabaseSchema> {
  if (!mongoDb) throw new Error('MongoDB not connected');
  const loaded: Record<string, unknown[]> = {};
  for (const col of COLLECTIONS) {
    const docs = await mongoDb.collection(col).find({}, { projection: { _id: 0 } }).toArray();
    loaded[col] = docs;
  }
  return loaded as unknown as DatabaseSchema;
}

async function persistLocal(): Promise<void> {
  if (!memoryDb) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${STORE_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(memoryDb, null, 2), 'utf8');
  fs.renameSync(tmpFile, STORE_FILE);
}

export function getDb(): DatabaseSchema {
  if (!memoryDb) {
    memoryDb = buildSeedDatabase();
  }
  return memoryDb;
}

export async function saveCollections(keys: Array<keyof DatabaseSchema>): Promise<void> {
  if (!memoryDb) return;
  if (activeMode === 'mongodb' && mongoDb) {
    for (const key of keys) {
      const col = mongoDb.collection(key);
      const docs = memoryDb[key] as unknown as Array<Record<string, unknown> & { id: string }>;
      // Replace snapshot cleanly per modified collection
      await col.deleteMany({});
      if (docs.length > 0) {
        await col.insertMany(docs.map((d) => ({ ...d })));
      }
    }
    return;
  }
  await persistLocal();
}

export function getDbStatus(): {
  mode: 'mongodb' | 'local-file';
  connected: boolean;
  databaseName: string;
} {
  return {
    mode: activeMode,
    connected: true,
    databaseName: activeDbName,
  };
}
