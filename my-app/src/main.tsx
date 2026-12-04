import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import 'bootstrap-icons/font/bootstrap-icons.css';
import './index.css'
import {BrowserRouter} from "react-router-dom";
import {Provider} from "react-redux";
import {store} from "./store";
import ToastProvider from "./components/ui/toast/ToastProvider.tsx";
import {restoreSession} from "./auth/session.ts";

// Log back in from the saved token, unless it has expired.
restoreSession();

ReactDOM.createRoot(document.getElementById('root')!).render(
    <Provider store={store}>
        <BrowserRouter>
            <ToastProvider>
                <App/>
            </ToastProvider>
        </BrowserRouter>
    </Provider>
)
