// app/store.js
import { configureStore } from '@reduxjs/toolkit';
import streamsReducer from './slice/slice';

export const store=configureStore({
  reducer: {
    streams: streamsReducer
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['remotestreams/streamAdded'], // If needed
        ignoredPaths: ['remotestreams.streams'] // If storing complex metadata
      }
    })
});