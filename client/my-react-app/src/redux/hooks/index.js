import { useDispatch, useSelector } from "react-redux";

export const useAppDispatch = () => useDispatch(); // ✅ Correct function wrapper
export const useAppSelector = useSelector; // ✅ Already fine
