import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { ShoppingBag, Search, User, LogOut, Package, Plus, Minus, Trash2, Leaf, ShieldCheck, X, Menu } from "lucide-react";

const money = (value) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
const emptyForm = { name: "", description: "", category: "General", price: "", stock: "0", image: "" };

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("estocks_user") || "null"));
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState(() => JSON.parse(localStorage.getItem("estocks_cart") || "[]"));
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [view, setView] = useState("shop");
  const [modal, setModal] = useState("");
  const [notice, setNotice] = useState("");
  const [authMode, setAuthMode] = useState("login");
  const [auth, setAuth] = useState({ name: "", email: "", password: "" });
  const [address, setAddress] = useState("");
  const [productForm, setProductForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [busy, setBusy] = useState(false);

  const total = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.quantity, 0), [cart]);
  const categories = ["All", ...new Set(products.map((p) => p.category).filter(Boolean))];
  const filtered = products.filter((p) => (category === "All" || p.category === category) && p.name.toLowerCase().includes(search.toLowerCase()));

  useEffect(() => { localStorage.setItem("estocks_cart", JSON.stringify(cart)); }, [cart]);
  useEffect(() => { loadProducts(); }, []);
  useEffect(() => { if (user && view === "orders") loadOrders(); }, [user, view]);

  async function loadProducts() {
    try { setProducts(await api("/products")); } catch (error) { setNotice(error.message); }
  }
  async function loadOrders() {
    try { setOrders(await api(user.role === "admin" ? "/orders" : "/orders/mine")); } catch (error) { setNotice(error.message); }
  }
  function saveSession(data) {
    localStorage.setItem("estocks_token", data.token);
    localStorage.setItem("estocks_user", JSON.stringify(data.user));
    setUser(data.user); setModal(""); setNotice(`Welcome, ${data.user.name}!`); setAuth({ name: "", email: "", password: "" });
  }
  async function submitAuth(event) {
    event.preventDefault(); setBusy(true);
    try { saveSession(await api(`/auth/${authMode}`, { method: "POST", body: JSON.stringify(auth) })); }
    catch (error) { setNotice(error.message); } finally { setBusy(false); }
  }
  function logout() {
    localStorage.removeItem("estocks_token"); localStorage.removeItem("estocks_user");
    setUser(null); setOrders([]); setView("shop"); setNotice("You have signed out.");
  }
  function addToCart(product) {
    if (product.stock < 1) return setNotice("This product is out of stock.");
    setCart((old) => {
      const found = old.find((item) => item._id === product._id);
      if (found) return old.map((item) => item._id === product._id ? { ...item, quantity: Math.min(item.quantity + 1, product.stock) } : item);
      return [...old, { ...product, quantity: 1 }];
    });
    setNotice(`${product.name} added to cart`);
  }
  function changeQty(id, delta) {
    setCart((old) => old.map((item) => item._id === id ? { ...item, quantity: Math.max(1, Math.min(item.quantity + delta, products.find((p) => p._id === id)?.stock || item.quantity)) } : item));
  }
  async function checkout(event) {
    event.preventDefault();
    if (!user) { setModal("auth"); return; }
    setBusy(true);
    try {
      const order = await api("/orders", { method: "POST", body: JSON.stringify({ items: cart.map((item) => ({ productId: item._id, quantity: item.quantity })), shippingAddress: address }) });
      setCart([]); setAddress(""); setModal(""); setView("orders"); setNotice(`Order ${order._id.slice(-7).toUpperCase()} placed successfully.`);
      await loadProducts(); await loadOrders();
    } catch (error) { setNotice(error.message); } finally { setBusy(false); }
  }
  async function saveProduct(event) {
    event.preventDefault(); setBusy(true);
    const payload = { ...productForm, price: Number(productForm.price), stock: Number(productForm.stock) };
    try {
      await api(editingId ? `/products/${editingId}` : "/products", { method: editingId ? "PUT" : "POST", body: JSON.stringify(payload) });
      setProductForm(emptyForm); setEditingId(""); setModal(""); await loadProducts(); setNotice("Product saved successfully.");
    } catch (error) { setNotice(error.message); } finally { setBusy(false); }
  }
  function editProduct(product) {
    setProductForm({ name: product.name, description: product.description || "", category: product.category || "General", price: String(product.price), stock: String(product.stock), image: product.image || "" });
    setEditingId(product._id); setModal("product");
  }
  async function deleteProduct(id) {
    if (!window.confirm("Delete this product?")) return;
    try { await api(`/products/${id}`, { method: "DELETE" }); await loadProducts(); setNotice("Product deleted."); }
    catch (error) { setNotice(error.message); }
  }
  async function updateStatus(id, status) {
    try { await api(`/orders/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }); await loadOrders(); setNotice("Order status updated."); }
    catch (error) { setNotice(error.message); }
  }

  return <div className="app-shell">
    <header className="topbar">
      <button className="brand" onClick={() => setView("shop")}><span className="brand-mark"><Leaf size={21}/></span><span>E&lt;Stocks<small>SHOP SMARTER. LIVE GREENER.</small></span></button>
      <nav className="desktop-nav">
        <button className={view === "shop" ? "nav-active" : ""} onClick={() => setView("shop")}>Shop</button>
        {user && <button className={view === "orders" ? "nav-active" : ""} onClick={() => setView("orders")}>My orders</button>}
        {user?.role === "admin" && <button className={view === "admin" ? "nav-active" : ""} onClick={() => setView("admin")}>Manage store</button>}
      </nav>
      <div className="header-actions">
        <button className="icon-button cart-button" onClick={() => setModal("cart")} aria-label="Open cart"><ShoppingBag size={19}/><span className="cart-count">{cart.reduce((n, i) => n + i.quantity, 0)}</span></button>
        {user ? <><span className="user-chip"><User size={15}/>{user.name.split(" ")[0]}</span><button className="icon-button" onClick={logout} title="Sign out"><LogOut size={18}/></button></> : <button className="btn btn-outline btn-small" onClick={() => setModal("auth")}>Sign in</button>}
      </div>
    </header>

    {notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice("")} aria-label="Dismiss"><X size={15}/></button></div>}

    {view === "shop" && <>
      <section className="hero">
        <div className="hero-copy"><span className="eyebrow"><Leaf size={14}/> THE EVERYDAY MARKETPLACE</span><h1>Good finds.<br/><em>Better living.</em></h1><p>Thoughtful essentials for your everyday life. Discover products you'll love, at prices that make sense.</p><button className="btn btn-primary" onClick={() => document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" })}>Explore collection <span>↗</span></button><div className="hero-points"><span><ShieldCheck size={16}/> Secure checkout</span><span><Package size={16}/> Order tracking</span></div></div>
        <div className="hero-art"><div className="art-circle"></div><div className="art-card art-card-one"><Leaf size={24}/><b>Choose better</b><small>Everyday essentials</small></div><div className="art-card art-card-two"><ShoppingBag size={25}/><b>Made for you</b><small>Simple shopping</small></div><div className="art-sticker">E&lt;S<br/><small>EST. 2026</small></div></div>
      </section>
      <main id="catalog" className="catalog section-wrap">
        <div className="section-heading"><div><span className="eyebrow">OUR COLLECTION</span><h2>Find your next favourite.</h2><p>Explore our curated collection of everyday products.</p></div><div className="search-box"><Search size={18}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products..."/></div></div>
        <div className="category-row">{categories.map((c) => <button key={c} className={category === c ? "category active" : "category"} onClick={() => setCategory(c)}>{c}</button>)}</div>
        <div className="product-grid">{filtered.map((p) => <article className="product-card" key={p._id}><div className="product-image">{p.image ? <img src={p.image} alt={p.name} onError={(e) => { e.currentTarget.style.display = "none"; }}/> : <div className="image-placeholder"><Leaf size={35}/></div>}<span className="product-category">{p.category}</span></div><div className="product-info"><div><h3>{p.name}</h3><p>{p.description}</p></div><div className="product-bottom"><strong>{money(p.price)}</strong><button className="add-button" onClick={() => addToCart(p)} disabled={p.stock < 1} aria-label={`Add ${p.name} to cart`}><Plus size={19}/></button></div><small className={p.stock < 1 ? "stock out" : "stock"}>{p.stock > 0 ? `${p.stock} in stock` : "Out of stock"}</small>{user?.role === "admin" && <div className="admin-product-actions"><button onClick={() => editProduct(p)}>Edit</button><button onClick={() => deleteProduct(p._id)}>Delete</button></div>}</div></article>)}</div>
        {!filtered.length && <div className="empty-state"><ShoppingBag size={35}/><h3>No products found</h3><p>Try another search or category.</p></div>}
      </main>
    </>}

    {view === "orders" && <main className="section-wrap page-content"><span className="eyebrow">YOUR ACCOUNT</span><h2>{user?.role === "admin" ? "All customer orders" : "Your orders"}</h2><p className="muted">Keep an eye on every order, from placement to delivery.</p><div className="orders-list">{orders.map((order) => <article className="order-card" key={order._id}><div className="order-top"><div><small>ORDER #{order._id.slice(-7).toUpperCase()}</small><h3>{money(order.total)}</h3><span>{new Date(order.createdAt).toLocaleString()}</span>{user?.role === "admin" && <p className="muted">Customer: {order.user?.name} · {order.user?.email}</p>}</div><span className={`status status-${order.status.toLowerCase()}`}>{order.status}</span></div><div className="order-items">{order.items.map((item, i) => <span key={`${order._id}-${i}`}>{item.name} × {item.quantity}</span>)}</div><p className="muted">Deliver to: {order.shippingAddress}</p>{user?.role === "admin" && <div className="status-control"><label>Update status</label><select value={order.status} onChange={(e) => updateStatus(order._id, e.target.value)}>{["Placed", "Processing", "Shipped", "Delivered", "Cancelled"].map((s) => <option key={s}>{s}</option>)}</select></div>}</article>)}{!orders.length && <div className="empty-state"><Package size={35}/><h3>No orders yet</h3><p>Your orders will appear here after checkout.</p><button className="btn btn-primary" onClick={() => setView("shop")}>Start shopping</button></div>}</div></main>}

    {view === "admin" && user?.role === "admin" && <main className="section-wrap page-content"><div className="admin-heading"><div><span className="eyebrow">STORE CONTROL</span><h2>Product management</h2><p className="muted">Add and maintain your store catalogue.</p></div><button className="btn btn-primary" onClick={() => { setProductForm(emptyForm); setEditingId(""); setModal("product"); }}><Plus size={17}/> Add product</button></div><div className="admin-summary"><div><span>Total products</span><strong>{products.length}</strong></div><div><span>Total orders</span><strong>{orders.length}</strong></div><div><span>Products in stock</span><strong>{products.filter((p) => p.stock > 0).length}</strong></div></div><button className="btn btn-outline" onClick={() => { setView("orders"); loadOrders(); }}>View all orders</button><div className="admin-table-wrap"><table><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead><tbody>{products.map((p) => <tr key={p._id}><td>{p.name}</td><td>{p.category}</td><td>{money(p.price)}</td><td>{p.stock}</td><td><button className="table-action" onClick={() => editProduct(p)}>Edit</button><button className="table-action danger" onClick={() => deleteProduct(p._id)}>Delete</button></td></tr>)}</tbody></table></div></main>}

    <footer><div className="footer-brand"><Leaf size={19}/> E&lt;Stocks</div><span>Simple shopping. Thoughtful living.</span><span>© 2026 E&lt;Stocks</span></footer>

    {modal && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setModal(""); }}><section className={`modal ${modal === "cart" ? "cart-modal" : ""}`} role="dialog" aria-modal="true">
      <button className="modal-close" onClick={() => setModal("")} aria-label="Close"><X size={20}/></button>
      {modal === "auth" && <><span className="eyebrow">WELCOME TO E&lt;STOCKS</span><h2>{authMode === "login" ? "Welcome back." : "Create your account."}</h2><p className="muted">Sign in to manage your shopping and orders.</p><form onSubmit={submitAuth} className="form-stack">{authMode === "register" && <label>Full name<input required value={auth.name} onChange={(e) => setAuth({ ...auth, name: e.target.value })} placeholder="Your name"/></label>}<label>Email address<input required type="email" value={auth.email} onChange={(e) => setAuth({ ...auth, email: e.target.value })} placeholder="you@example.com"/></label><label>Password<input required minLength="6" type="password" value={auth.password} onChange={(e) => setAuth({ ...auth, password: e.target.value })} placeholder="At least 6 characters"/></label><button className="btn btn-primary full" disabled={busy}>{busy ? "Please wait..." : authMode === "login" ? "Sign in" : "Create account"}</button></form><p className="switch-auth">{authMode === "login" ? "New here?" : "Already have an account?"} <button onClick={() => setAuthMode(authMode === "login" ? "register" : "login")}>{authMode === "login" ? "Create an account" : "Sign in"}</button></p></>}
      {modal === "cart" && <><span className="eyebrow">YOUR BAG</span><h2>Shopping cart <small>({cart.reduce((n, i) => n + i.quantity, 0)})</small></h2><div className="cart-items">{cart.map((item) => <div className="cart-item" key={item._id}><div className="cart-thumb">{item.image ? <img src={item.image} alt=""/> : <Leaf/>}</div><div className="cart-item-info"><b>{item.name}</b><strong>{money(item.price)}</strong><div className="quantity"><button onClick={() => changeQty(item._id, -1)}><Minus size={13}/></button><span>{item.quantity}</span><button onClick={() => changeQty(item._id, 1)}><Plus size={13}/></button><button className="remove" onClick={() => setCart((old) => old.filter((p) => p._id !== item._id))}><Trash2 size={14}/></button></div></div></div>)}{!cart.length && <div className="empty-state"><ShoppingBag size={30}/><p>Your cart is waiting for something good.</p></div>}</div>{!!cart.length && <><div className="cart-total"><span>Subtotal</span><strong>{money(total)}</strong></div><form onSubmit={checkout} className="form-stack"><label>Delivery address<textarea required rows="3" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Enter your complete delivery address"/></label><button className="btn btn-primary full" disabled={busy}>{busy ? "Placing order..." : `Place order · ${money(total)}`}</button><small className="muted">Demo checkout — no payment is collected.</small></form></>}</>}
      {modal === "product" && <><span className="eyebrow">STORE INVENTORY</span><h2>{editingId ? "Edit product" : "Add a product"}</h2><form onSubmit={saveProduct} className="form-stack"><label>Product name<input required value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}/></label><label>Description<textarea rows="2" value={productForm.description} onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}/></label><div className="form-row"><label>Price (₹)<input required min="0" type="number" value={productForm.price} onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}/></label><label>Stock<input required min="0" type="number" value={productForm.stock} onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}/></label></div><label>Category<input value={productForm.category} onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}/></label><label>Image URL<input type="url" value={productForm.image} onChange={(e) => setProductForm({ ...productForm, image: e.target.value })} placeholder="https://..."/></label><button className="btn btn-primary full" disabled={busy}>{busy ? "Saving..." : "Save product"}</button></form></>}
    </section></div>}
  </div>;
}