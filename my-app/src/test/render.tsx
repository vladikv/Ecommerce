import {ReactElement} from "react";
import {render} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import {Provider} from "react-redux";
import {store} from "../store";
import ToastProvider from "../components/ui/toast/ToastProvider.tsx";

/** Renders UI with the providers the app has: Redux store, router and toasts. */
export const renderWithProviders = (ui: ReactElement, {route = "/"}: { route?: string } = {}) =>
    render(
        <Provider store={store}>
            <MemoryRouter initialEntries={[route]}>
                <ToastProvider>{ui}</ToastProvider>
            </MemoryRouter>
        </Provider>,
    );
