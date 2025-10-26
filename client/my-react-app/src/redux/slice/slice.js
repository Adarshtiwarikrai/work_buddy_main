//import { createSlice } from "@reduxjs/toolkit";

// export const counterSlice = createSlice({
//   name: "remotestreams",
//   initialState: new Map(),
//   reducers: {
//     add: (state, action) => {
//       return new Map(state).set(action.payload.key, action.payload.value); // ✅ Always return a new Map
//     },
//     remove: (state, action) => {
//       const newState = new Map(state);
//       newState.delete(action.payload.key);
//       return newState; // ✅ Return a new Map
//     },
//     clear: () => new Map(), // ✅ Reset the Map
//   },
// });

// export const { add, remove, clear } = counterSlice.actions;
// export default counterSlice.reducer;

// import { createSlice } from "@reduxjs/toolkit";

// export const counterSlice = createSlice({
//   name: "remotestreams",
//   initialState: {}, // ✅ Use plain object instead of Map
//   reducers: {
//     add: (state, action) => {
//       return { ...state, [action.payload.key]: action.payload.value }; // ✅ Store as an object
//     },
//     remove: (state, action) => {
//       const newState = { ...state };
//       delete newState[action.payload.key]; // ✅ Remove from object
//       return newState;
//     },
//     clear: () => ({}), // ✅ Reset state to an empty object
//   },
// });

// export const { add, remove, clear } = counterSlice.actions;
// export default counterSlice.reducer;
























// // import { createSlice } from "@reduxjs/toolkit";

// // export const counterSlice = createSlice({
    
// //     initialState: new Map(),
// //     name: "remotestreams",
// //     reducers: {
// //       add: (state, action) => {
// //         state.set(action.payload.key, action.payload.value);
// //       },
// //       remove: (state, action) => {
// //         state.delete(action.payload.key);
// //       },
// //       clear: () => new Map(), // //✅ Reset the Map
// //     },
// // })
// // export const { add,remove,clear } = counterSlice.actions;
// // export default counterSlice.reducer;


// // initialState: new Map(),
//     // name:'remotestream',
//     // reducers:{
//     //     add: (state, action) => {
//     //         state.set(action.payload.key, action.payload.value);
//     //       },
//     //     remove: (state, action) => {
//     //         state.delete(action.payload.key);
//     //       },
//     //     clear: () => new Map(), // Resets state
//     // },









// import { createSlice } from "@reduxjs/toolkit";

// export const counterReducer = createSlice({
//   name: "remotestreams",
//   initialState: { users: {} },
//   reducers: {
//     add: (state, action) => {
//       state.users[action.payload.userId] = { userId: action.payload.userId, streamId: action.payload.streamId };
//     },
//     remove: (state, action) => {
//       delete state.users[action.payload.userId];
//     },
//     clear: (state) => {
//       state.users = {};
//     },
//   },
// });

// export const { add, remove, clear } = counterReducer.actions;
// export default counterReducer.reducer;













// features/streams/streamsSlice.js
import { createSlice } from '@reduxjs/toolkit';

const streamsSlice = createSlice({
  name: 'remotestreams',
  initialState: {
    streams: {}, // { [streamId]: metadata }
    activeIds: []
  },
  reducers: {
    streamAdded: (state, action) => {
      const { id, metadata } = action.payload;
      state.streams[id] = metadata;
      state.activeIds.push(id);
    },
    streamRemoved: (state, action) => {
      const id = action.payload;
      delete state.streams[id];
      state.activeIds = state.activeIds.filter(streamId => streamId !== id);
    }
  }
});

export const { streamAdded, streamRemoved } = streamsSlice.actions;
export const selectAllStreams = (state) => {
  if(!state.streams){
    console.log("state.streams is undefined")
    return []
  }
  console.log("state.streams is ddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd",state.streams)
  return state.streams.activeIds.map(id => ({
  id,
  metadata: state.streams.streams[id]
}))};

export default streamsSlice.reducer;