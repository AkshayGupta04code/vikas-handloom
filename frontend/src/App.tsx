import { Route, Routes } from 'react-router-dom'
import RequireAdmin from './auth/RequireAuth'
import Layout from './components/Layout'
import Home from './pages/Home'
import Shop from './pages/Shop'
import Categories from './pages/Categories'
import ProductDetail from './pages/ProductDetail'
import Showroom from './pages/Showroom'
import About from './pages/About'
import Contact from './pages/Contact'
import AdminLayout from './pages/admin/AdminLayout'
import AdminProducts from './pages/admin/AdminProducts'
import AdminCategories from './pages/admin/AdminCategories'
import AdminPreviews from './pages/admin/AdminPreviews'
import AdminSettings from './pages/admin/AdminSettings'
import AdminLogin from './pages/admin/AdminLogin'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/categories" element={<Categories />} />
        <Route path="/product/:id" element={<ProductDetail />} />
        <Route path="/showroom" element={<Showroom />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route element={<RequireAdmin />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminProducts />} />
            <Route path="categories" element={<AdminCategories />} />
            <Route path="previews" element={<AdminPreviews />} />
            <Route path="settings" element={<AdminSettings />} />
          </Route>
        </Route>
        <Route path="*" element={<div className="container-x py-24 text-center"><h1 className="text-4xl">Page not found</h1></div>} />
      </Route>
    </Routes>
  )
}