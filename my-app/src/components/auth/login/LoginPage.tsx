import {useFormik} from "formik";
import {Link, Navigate, useNavigate, useSearchParams} from "react-router-dom";
import {useState} from "react";
import * as Yup from "yup";
import {ILogin, ILoginResult} from "../../../entities/Auth.ts";
import http_common from "../../../http_common.ts";
import {safeRedirect, startSession} from "../../../auth/session.ts";
import {useAuth} from "../../../auth/useAuth.ts";
import {getErrorMessage} from "../../../utils/errors.ts";
import Card from "../../ui/Card.tsx";
import TextField from "../../ui/TextField.tsx";
import Button from "../../ui/Button.tsx";
import Alert from "../../ui/Alert.tsx";

const loginSchema = Yup.object({
    email: Yup.string().required("Email is required").email("Invalid email"),
    password: Yup.string().required("Password is required"),
});

function LoginPage() {
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const redirect = safeRedirect(params.get("redirect"));
    const {isAuth} = useAuth();
    const [message, setMessage] = useState("");

    const handleLogin = async (values: ILogin) => {
        try {
            const {data} = await http_common.post<ILoginResult>("/api/account/login", values);
            startSession(data.token);
            navigate(redirect, {replace: true});
        } catch (err) {
            setMessage(getErrorMessage(err, "Invalid email or password"));
        }
    };

    const {errors, touched, isSubmitting, getFieldProps, handleSubmit} = useFormik<ILogin>({
        initialValues: {email: "", password: ""},
        validationSchema: loginSchema,
        onSubmit: handleLogin,
    });

    if (isAuth && !isSubmitting) {
        return <Navigate to={redirect} replace/>;
    }

    return (
        <div className="flex justify-center py-8">
            <Card className="w-full max-w-md p-8">
                <div className="mb-6 text-center">
                    <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-xl text-white">
                        <i className="bi bi-bag" aria-hidden="true"/>
                    </span>
                    <h1 className="text-2xl font-bold text-slate-900">Welcome back</h1>
                    <p className="mt-1 text-sm text-slate-500">Log in to manage the store</p>
                </div>

                {message && <Alert className="mb-5">{message}</Alert>}

                <form onSubmit={handleSubmit} noValidate>
                    <TextField label="Email" type="email" autoComplete="email" placeholder="you@example.com"
                               {...getFieldProps("email")} error={touched.email && errors.email}/>
                    <TextField label="Password" type="password" autoComplete="current-password"
                               {...getFieldProps("password")} error={touched.password && errors.password}/>
                    <Button type="submit" className="w-full" loading={isSubmitting}>Log in</Button>
                </form>
                <p className="mt-6 text-center text-sm text-slate-500">
                    No account yet?{" "}
                    <Link to={`/register${params.get("redirect") ? `?redirect=${encodeURIComponent(redirect)}` : ""}`}
                          className="font-medium text-indigo-600 hover:underline">Sign up</Link>
                </p>
            </Card>
        </div>
    );
}

export default LoginPage;
