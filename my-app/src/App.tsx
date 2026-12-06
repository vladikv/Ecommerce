import {Route, Routes} from "react-router-dom";
import DefaultLayout from "./components/containers/default/DefaultLayout.tsx";
import CategoryListPage from "./components/admin/category/list/CategoryListPage.tsx";
import CategoryCreatePage from "./components/admin/category/create/CategoryCreatePage.tsx";
import CategoryEditPage from "./components/admin/category/edit/CategoryEditPage.tsx";
import ProductListPage from "./components/admin/product/list/ProductListPage.tsx";
import ProductCreatePage from "./components/admin/product/create/ProductCreatePage.tsx";
import ProductEditPage from "./components/admin/product/edit/ProductEditPage.tsx";
import LoginPage from "./components/auth/login/LoginPage.tsx";
import RegisterPage from "./components/auth/register/RegisterPage.tsx";
import HomePage from "./components/home/HomePage.tsx";
import CatalogPage from "./components/catalog/CatalogPage.tsx";
import ProductPage from "./components/catalog/ProductPage.tsx";
import NotFoundPage from "./components/common/NotFoundPage.tsx";
import RequireAdmin from "./auth/RequireAdmin.tsx";
import AuthInterceptor from "./auth/AuthInterceptor.tsx";
import RequireAuth from "./auth/RequireAuth.tsx";
import CartLoader from "./cart/CartLoader.tsx";
import CartPage from "./components/cart/CartPage.tsx";
import CheckoutPage from "./components/checkout/CheckoutPage.tsx";
import MyOrdersPage from "./components/orders/MyOrdersPage.tsx";
import OrderPage from "./components/orders/OrderPage.tsx";
import AdminOrderListPage from "./components/admin/order/AdminOrderListPage.tsx";
import AdminOrderPage from "./components/admin/order/AdminOrderPage.tsx";

function App() {
    return (
        <>
            <AuthInterceptor/>
            <CartLoader/>
            <Routes>
                <Route path="/" element={<DefaultLayout/>}>
                    <Route index element={<HomePage/>}/>
                    <Route path="login" element={<LoginPage/>}/>
                    <Route path="register" element={<RegisterPage/>}/>
                    <Route path="products" element={<CatalogPage/>}/>
                    <Route path="products/:id" element={<ProductPage/>}/>

                    <Route element={<RequireAuth/>}>
                        <Route path="cart" element={<CartPage/>}/>
                        <Route path="checkout" element={<CheckoutPage/>}/>
                        <Route path="orders" element={<MyOrdersPage/>}/>
                        <Route path="orders/:id" element={<OrderPage/>}/>
                    </Route>

                    <Route path="admin" element={<RequireAdmin/>}>
                        <Route path="category">
                            <Route path="list" element={<CategoryListPage/>}/>
                            <Route path="create" element={<CategoryCreatePage/>}/>
                            <Route path="edit/:id" element={<CategoryEditPage/>}/>
                        </Route>
                        <Route path="product">
                            <Route path="list" element={<ProductListPage/>}/>
                            <Route path="create" element={<ProductCreatePage/>}/>
                            <Route path="edit/:id" element={<ProductEditPage/>}/>
                        </Route>
                        <Route path="order">
                            <Route path="list" element={<AdminOrderListPage/>}/>
                            <Route path=":id" element={<AdminOrderPage/>}/>
                        </Route>
                    </Route>

                    <Route path="*" element={<NotFoundPage/>}/>
                </Route>
            </Routes>
        </>
    )
}

export default App
