import {useSelector} from "react-redux";
import {RootState} from "../store";
import {Roles} from "./roles.ts";

export const useAuth = () => {
    const {isAuth, user} = useSelector((state: RootState) => state.auth);
    return {isAuth, user, isAdmin: !!user?.roles?.includes(Roles.Admin)};
};
