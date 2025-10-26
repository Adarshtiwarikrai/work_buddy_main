import { useState,useEffect} from "react";
import { UseSocket } from "./usestate";
const Location = () => {
  const [lat, setLat] = useState(0);
  const [long, setLong] = useState(0);
  useEffect(() => {
    const location=navigator.geolocation.watchPosition((position) => {
      const {latitude,longitude} = position.coords;
      setLat(latitude);
      setLong(longitude);
      console.log(position.coords)
    })
  },[lat])
  return (
    <div>
      <h1>{lat}</h1>
      <p>{long}</p>
    </div>
  )
}
export default Location;