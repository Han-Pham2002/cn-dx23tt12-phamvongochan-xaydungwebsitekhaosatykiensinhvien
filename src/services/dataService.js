import { isFirebaseConfigured } from '../config/firebase.js';
import { getDefaultSeedData } from '../data/seedData.js';
import { createFirebaseService } from './firebaseService.js';
import { createLocalService } from './localService.js';

export const APP_MODE = isFirebaseConfigured ? 'firebase' : 'local';

export const dataService = isFirebaseConfigured
  ? createFirebaseService()
  : createLocalService(undefined, getDefaultSeedData);
