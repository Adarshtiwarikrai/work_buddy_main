import { useState } from 'react'
import {BrowserRouter,Routes,Route} from 'react-router-dom'
import Videocall from './video.jsx'
import Game from './game.jsx'
import Location from './location.jsx'
import './App.css'
import './index.css'
import CameraComponent from './v.jsx'
function App() {
  return (
  <BrowserRouter>
   <Routes>
   <Route path='game' element={<Game/>}/>
   <Route path='video' element={<Videocall/>}/>
   <Route path='location' element={<Location/>}/>
   <Route path='/cam' element={<CameraComponent/>}/>
   </Routes>
   </BrowserRouter>
  )
}
export default App
