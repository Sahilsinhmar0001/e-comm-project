import React from 'react';

export default function Cart({cart}){
  const total = cart.reduce((s,c)=>s + (c.price||0), 0);
  return (
    <div className="bg-white border p-2 rounded shadow">
      <div className="text-sm">Cart: {cart.length} items</div>
      <div className="text-sm font-semibold">Total: {(total/100).toFixed(2)} ₹</div>
    </div>
  );
}
