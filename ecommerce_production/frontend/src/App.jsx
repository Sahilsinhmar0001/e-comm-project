import React, {useEffect, useState} from 'react';
import axios from 'axios';
import ProductCard from './components/ProductCard';
import Cart from './components/Cart';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export default function App(){
  const [products, setProducts] = useState([]);
  const [q, setQ] = useState('');
  const [cart, setCart] = useState([]);

  useEffect(()=>{
    fetchProducts();
  },[]);

  async function fetchProducts(){
    try{
      const res = await axios.get(API + '/api/products?limit=24');
      setProducts(res.data.products || []);
    }catch(err){ console.error(err); }
  }

  const addToCart = (p) => setCart(prev => [...prev, p]);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow p-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <h1 className="text-xl font-bold">Demo E-Commerce</h1>
          <div className="flex gap-4">
            <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search" className="border px-3 py-1 rounded"/>
            <Cart cart={cart} />
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6">
        <section>
          <h2 className="text-lg font-semibold mb-4">Products</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {products.map(p=> <ProductCard key={p.id} p={p} addToCart={()=>addToCart(p)}/> )}
          </div>
        </section>
      </main>
    </div>
  );
}
