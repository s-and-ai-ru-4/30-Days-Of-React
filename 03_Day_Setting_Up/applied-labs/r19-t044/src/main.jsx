import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const product = { name: 'Field Notes', image: '/product.svg', imageAlt: 'A blue notebook with a cream paper cover' };

function ProductImage({ src, alt }) {
  return <img className="product-image" src={src} alt={alt} />;
}

function ProductCard({ description }) {
  return <article className="card">
    <ProductImage src={product.image} alt={product.imageAlt} />
    <div><p className="label">Stationery</p><h2>{product.name}</h2><p data-testid="description">{description}</p></div>
  </article>;
}

function App() {
  const [description, setDescription] = useState('A compact notebook for daily ideas.');
  return <main>
    <h1>Product card</h1>
    <label htmlFor="description">Description</label>
    <textarea id="description" value={description} onChange={(event) => setDescription(event.target.value)} />
    <ProductCard description={description} />
  </main>;
}

createRoot(document.getElementById('root')).render(<App />);
