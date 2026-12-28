How data/find/, data/find-also.json, data/find-kinds.json and data/find-words.json were made (28 Dec 2026). Not run on every update.
1. In the laptop's built-in browser, each certified cruelty-free brand's own Shopify shop was read (/products.json, name checked with /meta.json).
2. kinds.py: 120 kinds of thing, how to spot them in a product's name, and the words people use. situ.py: what problems, occasions and famous products mean.
3. cls.py sorts a product name into a kind. prod.py keeps products from all-vegan brands, or whose own shop page or tags say vegan (never "vegan collagen" and the like,
   never anything with honey, milk, silk or snail in its name). manual.json: products typed in by hand for brands without a readable shop.
4. words.py + wmap.py: which everyday words sit close to which kind (word vectors from the npm package wink-embeddings-sg-100d, MIT).
5. export.py <site folder> writes the data files. Then node scripts/build-finder.js and node scripts/test-finder.js.
