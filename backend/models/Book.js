
function createBook(data) {
  return {
    title: String(data.title || '').trim(),
    author: String(data.author || '').trim(),
    publisher: String(data.publisher || '').trim(),
    isbn: String(data.isbn || '').trim(),
    description: String(data.description || '').trim(),

    categoryId: data.categoryId || null,

    price: Number(data.price),
    salePrice: Number(data.salePrice ?? data.price),
    stock: Number(data.stock ?? 0),

    images: Array.isArray(data.images) ? data.images : [],

    isFeatured: Boolean(data.isFeatured),
    isActive: true,

    createdAt: new Date(),
    updatedAt: new Date()
  };
}

module.exports = { createBook };
