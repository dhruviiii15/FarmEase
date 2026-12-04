import mongoose from 'mongoose';

let connectionPromise: Promise<typeof mongoose | null> | null = null;
let lastConnectionWarning: string | null = null;

function isPlaceholderUri(uri: string): boolean {
  return (
    uri.includes('<username>') ||
    uri.includes('<password>') ||
    uri.includes('<cluster>')
  );
}

function getNormalizedMongoUri(): string | null {
  const raw = process.env.MONGODB_URI?.trim();
  if (!raw || isPlaceholderUri(raw)) {
    return null;
  }
  if (!raw.startsWith('mongodb://') && !raw.startsWith('mongodb+srv://')) {
    return null;
  }
  return raw;
}

export function isDatabaseConfigured(): boolean {
  return getNormalizedMongoUri() !== null;
}

export function isDatabaseConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

export function getDatabaseStatus(): {
  status: 'connected' | 'disconnected' | 'unconfigured';
  warning?: string;
} {
  if (isDatabaseConnected()) {
    return { status: 'connected' };
  }
  if (!isDatabaseConfigured()) {
    return {
      status: 'unconfigured',
      warning: lastConnectionWarning ?? undefined,
    };
  }
  return {
    status: 'disconnected',
    warning: lastConnectionWarning ?? undefined,
  };
}

export async function connectDatabase(): Promise<typeof mongoose | null> {
  if (isDatabaseConnected()) {
    lastConnectionWarning = null;
    return mongoose;
  }

  const rawUri = process.env.MONGODB_URI?.trim();
  if (!rawUri || isPlaceholderUri(rawUri)) {
    lastConnectionWarning =
      'MONGODB_URI is not configured with a live MongoDB Atlas connection string.';
    console.warn(
      '[FarmEase] MONGODB_URI is not configured. Database-backed APIs will remain offline until configured.'
    );
    return null;
  }

  const uri = getNormalizedMongoUri();
  if (!uri) {
    lastConnectionWarning =
      'MONGODB_URI must start with mongodb:// or mongodb+srv://.';
    console.warn(`[FarmEase] ${lastConnectionWarning}`);
    return null;
  }

  if (!connectionPromise) {
    mongoose.set('strictQuery', true);
    connectionPromise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 5000,
      })
      .then((conn) => {
        lastConnectionWarning = null;
        console.log('[FarmEase] Connected to MongoDB Atlas.');
        return conn;
      })
      .catch((err) => {
        connectionPromise = null;
        const message = err instanceof Error ? err.message : String(err);
        if (
          message.includes('ECONNREFUSED') &&
          (message.includes('127.0.0.1') || message.includes('localhost'))
        ) {
          lastConnectionWarning =
            'Local MongoDB (127.0.0.1:27017) is not running in this environment. Set MONGODB_URI to a MongoDB Atlas mongodb+srv:// URI.';
        } else {
          lastConnectionWarning =
            'Unable to reach MongoDB Atlas. Check MONGODB_URI, network access rules, and cluster status.';
        }
        console.warn(`[FarmEase] Database unavailable: ${lastConnectionWarning}`);
        return null;
      });
  }

  return connectionPromise;
}
