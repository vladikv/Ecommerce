import {useSelector} from "react-redux";
import {RootState} from "../store";
import {Roles} from "./roles.ts";

export const useAuth = () => {
    const {isAuth, user, ready} = useSelector((state: RootState) => state.auth);
    return {isAuth, user, ready, isAdmin: !!user?.roles?.includes(Roles.Admin)};
};
