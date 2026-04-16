// Background task must be imported before registerRootComponent so that
// TaskManager.defineTask() is called before any location events can arrive.
import './src/tasks/locationTask';

import { registerRootComponent } from 'expo';

import App from './App';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
