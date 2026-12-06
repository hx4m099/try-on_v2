-- Add the five existing studio products to inventory. Preserve edits on re-run.
BEGIN;

INSERT INTO public.categorias (nombre)
VALUES ('Polos'), ('Vestidos'), ('Faldas'), ('Capas')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO public.prendas (sku, nombre, categoria_id, valor_unitario, color, metadata)
SELECT 'STUDIO-' || p.slug, p.nombre, c.id, p.precio, p.color,
  jsonb_strip_nulls(jsonb_build_object('studio_slug', p.slug, 'image_url', p.foto, 'wearable_glb', p.glb))
FROM (VALUES
  ('polo-rayas', 'Polo de rayas', 'Polos', 89900, 'Azul marino', '/prendas/polo-estudio.webp', '/probador/ropa/polo.glb'),
  ('vestido-vino', 'Vestido midi granate', 'Vestidos', 219900, 'Granate', '/prendas/vestido-vino.webp', NULL),
  ('vestido-jade', 'Vestido corto jade', 'Vestidos', 179900, 'Jade', '/prendas/vestido-jade.webp', NULL),
  ('falda-plisada', 'Falda plisada', 'Faldas', 129900, 'Burdeos', '/prendas/falda-plisada.webp', NULL),
  ('capa-corta', 'Capa corta', 'Capas', 169900, 'Verde', '/prendas/capa-corta.webp', NULL)
) AS p(slug, nombre, categoria, precio, color, foto, glb)
JOIN public.categorias c ON c.nombre = p.categoria
ON CONFLICT (sku) DO NOTHING;

UPDATE public.prendas
SET metadata = (metadata - 'wearable_id') || '{"wearable_glb":"/probador/ropa/polo.glb"}'::jsonb
WHERE metadata->>'wearable_id' = 'polo' AND NOT (metadata ? 'wearable_glb');

COMMIT;
