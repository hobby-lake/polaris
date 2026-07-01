// --- エントリーポイント ---

import './utils/coloredLog'
import {
	launch
} from './core/bot';
import { initSchema } from './database/schema';

// === 立ち上げ ===
initSchema();
launch();