import {FormikHelpers, useFormik} from "formik";
import {Link, Navigate, useNavigate, useSearchParams} from "react-router-dom";
import {useState} from "react";
import * as Yup from "yup";
import {ILoginResult, IRegister} from "../../../entities/Auth.ts";
import http_common from "../../../http_common.ts";
import {safeRedirect, startSession} from "../../../auth/session.ts";
import {useAuth} from "../../../auth/useAuth.ts";
import {getErrorMessage, getFieldErrors} from "../../../utils/errors.ts";
import {useToast} from "../../ui/toast/useToast.ts";
import Card from "../../ui/Card.tsx";
import TextField from "../../ui/TextField.tsx";
import Button from "../../ui/Button.tsx";
import Alert from "../../ui/Alert.tsx";

interface RegisterValues extends IRegister {
    confirmPassword: string;
}

// Limits match RegisterDTO on the backend.
const registerSchema = Yup.object({
    email: Yup.string().trim().required("Email is required").email("Email is not valid").max(100),
    firstName: Yup.string().trim().required("First name is required").max(100),
    lastName: Yup.string().trim().required("Last name is required").max(100),
    phone: Yup.string().trim().required("Phone is required").max(20, "Phone must be at most 20 characters")
        .matches(/^[+\d][\d\s()-]*$/, "Phone may contain digits, spaces, +, - and brackets"),
    password: Yup.string().required("Password is required")
        .min(6, "Password must be 6-100 characters").max(100, "Password must be 6-100 characters"),
    confirmPassword: Yup.string().required("Repeat the password")
        .oneOf([Yup.ref("password")], "Passwords do not match"),
});

const initialValues: RegisterValues = {
    email: "", firstName: "", lastName: "", phone: "", password: "", confirmPassword: "",
};

function RegisterPage() {
    const navigate = useNavigate();
    const toast = useToast();
    const [params] = useSearchParams();
    const redirect = safeRedirect(params.get("redirect"));
    const {isAuth} = useAuth();
    const [message, setMessage] = useState("");

    const handleRegister = async (values: RegisterValues, {setErrors}: FormikHelpers<RegisterValues>) => {
        setMessage("");
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const {confirmPassword, ...dto} = values;
        try {
            const {data} = await http_common.post<ILoginResult>("/api/account/register", dto);
            startSession(data.token);
            toast.success("Welcome! Your account has been created.");
            navigate(redirect, {replace: true});
        } catch (err) {
            const fieldErrors = getFieldErrors(err);
            setErrors(fieldErrors);
            if (Object.keys(fieldErrors).length === 0) {
                setMessage(getErrorMessage(err, "Could not create the account"));
            }
        }
    };

    const {errors, touched, isSubmitting, getFieldProps, handleSubmit} = useFormik<RegisterValues>({
        initialValues,
        validationSchema: registerSchema,
        onSubmit: handleRegister,
    });

    if (isAuth && !isSubmitting) {
        return <Navigate to={redirect} replace/>;
    }

    return (
        <div className="flex justify-center py-8">
            <Card className="w-full max-w-lg p-8">
                <div className="mb-6 text-center">
                    <h1 className="text-2xl font-bold text-slate-900">Create an account</h1>
                    <p className="mt-1 text-sm text-slate-500">It takes less than a minute</p>
                </div>

                {message && <Alert className="mb-5">{message}</Alert>}

                <form onSubmit={handleSubmit} noValidate>
                    <TextField label="Email" type="email" autoComplete="email" placeholder="you@example.com"
                               {...getFieldProps("email")} error={touched.email && errors.email}/>
                    <div className="grid gap-x-4 sm:grid-cols-2">
                        <TextField label="First name" autoComplete="given-name"
                                   {...getFieldProps("firstName")} error={touched.firstName && errors.firstName}/>
                        <TextField label="Last name" autoComplete="family-name"
                                   {...getFieldProps("lastName")} error={touched.lastName && errors.lastName}/>
                    </div>
                    <TextField label="Phone" type="tel" autoComplete="tel" placeholder="+380 67 123 4567"
                               {...getFieldProps("phone")} error={touched.phone && errors.phone}/>
                    <div className="grid gap-x-4 sm:grid-cols-2">
                        <TextField label="Password" type="password" autoComplete="new-password"
                                   {...getFieldProps("password")} error={touched.password && errors.password}/>
                        <TextField label="Repeat password" type="password" autoComplete="new-password"
                                   {...getFieldProps("confirmPassword")}
                                   error={touched.confirmPassword && errors.confirmPassword}/>
                    </div>
                    <Button type="submit" className="w-full" loading={isSubmitting}>Create account</Button>
                </form>
                <p className="mt-6 text-center text-sm text-slate-500">
                    Already have an account?{" "}
                    <Link to={`/login${params.get("redirect") ? `?redirect=${encodeURIComponent(redirect)}` : ""}`}
                          className="font-medium text-indigo-600 hover:underline">Log in</Link>
                </p>
            </Card>
        </div>
    );
}

export default RegisterPage;
