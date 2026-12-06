import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import 'bootstrap-icons/font/bootstrap-icons.css';
import './index.css'
import {BrowserRouter} from "react-router-dom";
import {Provider} from "react-redux";
import {store} from "./store";
import ToastProvider from "./components/ui/toast/ToastProvider.tsx";
import {restoreSession} from "./auth/session.ts";
import {installSessionRefresh} from "./auth/refreshInterceptor.ts";
import http_common from "./http_common.ts";

// Expired access tokens are renewed with the refresh cookie and the request repeated.
installSessionRefresh(http_common);
// Sign back in from the refresh cookie, if there is a session (guards wait for this).
void restoreSession();

ReactDOM.createRoot(document.getElementById('root')!).render(
    <Provider store={store}>
        <BrowserRouter>
            <ToastProvider>
                <App/>
            </ToastProvider>
        </BrowserRouter>
    </Provider>
)
