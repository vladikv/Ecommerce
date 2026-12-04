import {ReactElement} from "react";
import {render} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import ToastProvider from "../components/ui/toast/ToastProvider.tsx";

/** Renders a page with the providers it needs: router and toasts. */
export const renderWithProviders = (ui: ReactElement, {route = "/"}: { route?: string } = {}) =>
    render(
        <MemoryRouter initialEntries={[route]}>
            <ToastProvider>{ui}</ToastProvider>
        </MemoryRouter>,
    );
