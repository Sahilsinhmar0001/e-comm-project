import React from 'react';

export default function ProductCard({p, addToCart}){
  return (
    <div className="bg-white rounded shadow p-4 flex flex-col">
      <img src={p.image_url || 'https://via.placeholder.com/300'} alt={p.title} className="w-full h-48 object-cover mb-3 rounded"/>
      <div className="flex-1">
        <h3 className="font-medium">{p.title}</h3>
        <p className="text-sm text-gray-600">{p.brand}</p>
      </div>
      <div className="mt-3 flex items-center justify-between">
        <div className="text-lg font-bold">{(p.price/100).toFixed(2)} ₹</div>
        <button onClick={addToCart} className="bg-indigo-600 text-white px-3 py-1 rounded">Add</button>
      </div>
    </div>
  );
}
