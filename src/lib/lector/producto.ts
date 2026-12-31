// Datos del programa que se vende en /lector-xml. Sin secretos: lo usan también los componentes del navegador.

export const LECTOR = {
  id: 'noud-lector', // metadata.producto en Stripe: distingue estas compras de las suscripciones de Noud XML
  nombre: 'Noud Lector',
  ruta: '/lector-xml',
  precio: 49, // MXN con IVA incluido. Stripe cobra este mismo número: página y cobro nunca difieren.
  moneda: 'MXN',
  diasDescarga: 30,
  soporte: 'soporte@noudxml.com',
};

/** Interruptor de la venta. Sin él, la página responde 404 y no aparece en menús ni en el sitemap. */
export const VENTA_VISIBLE = process.env.NEXT_PUBLIC_LECTOR_VENTA === '1';

/** Producto para los eventos de comercio de Google Analytics y del píxel de Meta. */
export const DATOS_GA = {
  currency: LECTOR.moneda,
  value: LECTOR.precio,
  items: [{ item_id: LECTOR.id, item_name: LECTOR.nombre, price: LECTOR.precio, quantity: 1 }],
};
export const DATOS_META = {
  currency: LECTOR.moneda,
  value: LECTOR.precio,
  content_ids: [LECTOR.id],
  content_name: LECTOR.nombre,
  content_type: 'product',
};
