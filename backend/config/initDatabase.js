
const { getDB } = require('./database');

const categories = [
  { id: '1', name: 'Văn học', icon: '📖' },
  { id: '2', name: 'Kỹ năng sống', icon: '🌱' },
  { id: '3', name: 'Tâm lý', icon: '🧠' },
  { id: '4', name: 'Kinh doanh', icon: '💼' },
  { id: '5', name: 'Thiếu nhi', icon: '🧸' },
  { id: '6', name: 'Giả tưởng', icon: '✨' },
  { id: '7', name: 'Trinh thám', icon: '🔎' },
  { id: '8', name: 'Lịch sử', icon: '🌍' },
  { id: '9', name: 'Kinh điển', icon: '📚' },
  { id: '10', name: 'Giáo dục', icon: '🎓' },
  { id: '11', name: 'Nấu ăn', icon: '🍳' },
];

const books = [
  {
    id: '1',
    title: 'Nhà Giả Kim',
    author: 'Paulo Coelho',
    categoryId: '1',
    isbn: '9786046948506',
    publisher: 'Nhà xuất bản Văn Học',
    salePrice: 79000,
    price: 99000,
    description: 'Hành trình của Santiago đi tìm kho báu và khám phá ý nghĩa của ước mơ, lựa chọn và cuộc sống.',
  },
  {
    id: '2',
    title: 'Mắt Biếc',
    author: 'Nguyễn Nhật Ánh',
    categoryId: '1',
    isbn: '9786041198289',
    publisher: 'Nhà xuất bản Trẻ',
    salePrice: 88000,
    price: 110000,
    description: 'Câu chuyện tình cảm trong trẻo nhưng nhiều day dứt về Ngạn và Hà Lan.',
  },
  {
    id: '3',
    title: 'Cho Tôi Xin Một Vé Đi Tuổi Thơ',
    author: 'Nguyễn Nhật Ánh',
    categoryId: '1',
    isbn: '9786041218437',
    publisher: 'Nhà xuất bản Trẻ',
    salePrice: 72000,
    price: 90000,
    description: 'Chuyến tàu quay về tuổi thơ với những trò nghịch ngợm, tình bạn và góc nhìn hồn nhiên của trẻ nhỏ.',
  },
  {
    id: '4',
    title: 'Đắc Nhân Tâm',
    author: 'Dale Carnegie',
    categoryId: '2',
    isbn: '',
    publisher: 'Nhà xuất bản Hồng Đức',
    salePrice: 85000,
    price: 110000,
    description: 'Những nguyên tắc giao tiếp, ứng xử và xây dựng mối quan hệ tích cực với mọi người.',
  },
  {
    id: '5',
    title: 'Tuổi Trẻ Đáng Giá Bao Nhiêu',
    author: 'Rosie Nguyễn',
    categoryId: '2',
    isbn: '9786043478600',
    publisher: 'Nhà xuất bản Hội Nhà Văn',
    salePrice: 68000,
    price: 85000,
    description: 'Những trải nghiệm và lời khuyên về học tập, làm việc, trải nghiệm để tuổi trẻ sống chủ động hơn.',
  },
  {
    id: '6',
    title: 'Đời Ngắn Đừng Ngủ Dài',
    author: 'Robin Sharma',
    categoryId: '2',
    isbn: '9786041219397',
    publisher: 'Nhà xuất bản Trẻ',
    salePrice: 69000,
    price: 89000,
    description: 'Những suy ngẫm ngắn gọn về lựa chọn, thói quen và cách sống có ý nghĩa mỗi ngày.',
  },
  {
    id: '7',
    title: 'Đi Tìm Lẽ Sống',
    author: 'Viktor E. Frankl',
    categoryId: '3',
    isbn: '9786045890165',
    publisher: 'Nhà xuất bản Tổng hợp TP. Hồ Chí Minh',
    salePrice: 85000,
    price: 105000,
    description: 'Tác phẩm suy ngẫm về ý nghĩa cuộc sống, trách nhiệm và sức mạnh tinh thần trước nghịch cảnh.',
  },
  {
    id: '8',
    title: 'Sức Mạnh Của Hiện Tại',
    author: 'Eckhart Tolle',
    categoryId: '3',
    isbn: '',
    publisher: 'Nhà xuất bản Tổng hợp TP. Hồ Chí Minh',
    salePrice: 89000,
    price: 109000,
    description: 'Cuốn sách hướng người đọc đến sự tỉnh thức và khả năng sống trọn vẹn trong hiện tại.',
  },
  {
    id: '9',
    title: 'Bạn Đắt Giá Bao Nhiêu?',
    author: 'Vãn Tình',
    categoryId: '3',
    isbn: '9786047740659',
    publisher: 'Nhà xuất bản Thế Giới',
    salePrice: 76000,
    price: 95000,
    description: 'Những câu chuyện về tình yêu, gia đình, sự nghiệp và giá trị của bản thân.',
  },
  {
    id: '10',
    title: 'Nghĩ Giàu Và Làm Giàu',
    author: 'Napoleon Hill',
    categoryId: '4',
    isbn: '9786045852484',
    publisher: 'Nhà xuất bản Tổng hợp TP. Hồ Chí Minh',
    salePrice: 99000,
    price: 125000,
    description: 'Những nguyên tắc về tư duy, mục tiêu và hành động được tác giả trình bày qua các câu chuyện thành công.',
  },
  {
    id: '11',
    title: 'Dế Mèn Phiêu Lưu Ký',
    author: 'Tô Hoài',
    categoryId: '5',
    isbn: '',
    publisher: 'Nhà xuất bản Kim Đồng',
    salePrice: 65000,
    price: 80000,
    description: 'Cuộc phiêu lưu của chú Dế Mèn qua nhiều vùng đất và những bài học về tình bạn, lòng dũng cảm.',
  },
  {
    id: '12',
    title: 'Harry Potter Và Hòn Đá Phù Thủy',
    author: 'J.K. Rowling',
    categoryId: '6',
    isbn: '',
    publisher: 'Nhà xuất bản Trẻ',
    salePrice: 120000,
    price: 145000,
    description: 'Hành trình bước vào thế giới phép thuật đầy kỳ diệu của cậu bé Harry Potter.',
  },
  {
    id: '13',
    title: 'Sherlock Holmes',
    author: 'Arthur Conan Doyle',
    categoryId: '7',
    isbn: '',
    publisher: 'Nhà xuất bản Văn Học',
    salePrice: 95000,
    price: 115000,
    description: 'Những vụ án bí ẩn được phá giải bằng khả năng quan sát và suy luận tài tình.',
  },
  {
    id: '14',
    title: 'Cây Cam Ngọt Của Tôi',
    author: 'José Mauro de Vasconcelos',
    categoryId: '1',
    isbn: '',
    publisher: 'Nhà xuất bản Hội Nhà Văn',
    salePrice: 85000,
    price: 105000,
    description: 'Câu chuyện cảm động về tuổi thơ, tình yêu thương và những mất mát.',
  },
  {
    id: '15',
    title: 'Rừng Na Uy',
    author: 'Haruki Murakami',
    categoryId: '1',
    isbn: '',
    publisher: 'Nhà xuất bản Hội Nhà Văn',
    salePrice: 110000,
    price: 135000,
    description: 'Câu chuyện về tuổi trẻ, tình yêu, ký ức và những biến động nội tâm.',
  },
  {
    id: '16',
    title: 'Sapiens - Lược Sử Loài Người',
    author: 'Yuval Noah Harari',
    categoryId: '8',
    isbn: '',
    publisher: 'Nhà xuất bản Thế Giới',
    salePrice: 160000,
    price: 190000,
    description: 'Khám phá lịch sử phát triển của loài người từ thời cổ đại đến xã hội hiện đại.',
  },
  {
    id: '17',
    title: 'Muôn Kiếp Nhân Sinh',
    author: 'Nguyên Phong',
    categoryId: '3',
    isbn: '',
    publisher: 'Nhà xuất bản Tổng hợp TP. Hồ Chí Minh',
    salePrice: 145000,
    price: 170000,
    description: 'Những câu chuyện suy ngẫm về nhân quả, cuộc sống và cách con người nhìn nhận thế giới.',
  },
  {
    id: '18',
    title: 'Không Gia Đình',
    author: 'Hector Malot',
    categoryId: '9',
    isbn: '',
    publisher: 'Nhà xuất bản Văn Học',
    salePrice: 98000,
    price: 120000,
    description: 'Hành trình trưởng thành đầy gian nan nhưng giàu tình người của cậu bé Rémi.',
  },
  {
    id: '19',
    title: 'Tôi Tự Học',
    author: 'Nguyễn Duy Cần',
    categoryId: '10',
    isbn: '',
    publisher: 'Nhà xuất bản Trẻ',
    salePrice: 75000,
    price: 90000,
    description: 'Những phương pháp học tập, rèn luyện tư duy và phát triển bản thân.',
  },
  {
    id: '20',
    title: 'Nấu Ăn Ngon Mỗi Ngày',
    author: 'Nhiều tác giả',
    categoryId: '11',
    isbn: '',
    publisher: 'Nhà xuất bản Phụ Nữ',
    salePrice: 89000,
    price: 105000,
    description: 'Tổng hợp các công thức món ăn gia đình dễ thực hiện mỗi ngày.',
  },
];

async function initDatabase() {
  const db = getDB();

  const collectionNames = [
    'users',
    'books',
    'categories',
    'carts',
    'orders',
    'reviews',
    'vouchers',
  ];

  const existing = await db.listCollections({}, { nameOnly: true }).toArray();
  const existingNames = existing.map(item => item.name);

  for (const name of collectionNames) {
    if (!existingNames.includes(name)) {
      await db.createCollection(name);
      console.log(`Da tao collection: ${name}`);
    }
  }

  const categoryCollection = db.collection('categories');
  const bookCollection = db.collection('books');

  // Them danh muc, khong xoa du lieu cu
  for (const category of categories) {
    await categoryCollection.updateOne(
      { id: category.id },
      {
        $setOnInsert: {
          ...category,
          isActive: true,
          createdAt: new Date(),
        },
      },
      { upsert: true }
    );
  }

  // Them sach, khong ghi de sach da ton tai
  for (const book of books) {
    await bookCollection.updateOne(
      { seedId: book.id },
      {
        $setOnInsert: {
          ...book,
          seedId: book.id,
          stock: 50,
          sold: 0,
          rating: 0,
          reviewCount: 0,
          images: [],
          isFeatured: false,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      },
      { upsert: true }
    );
  }

  await bookCollection.createIndex({ title: 1 });
  await bookCollection.createIndex({ author: 1 });
  await bookCollection.createIndex({ categoryId: 1 });
  await bookCollection.createIndex({ seedId: 1 }, { unique: true });

  console.log('Da khoi tao danh muc va sach cho THU UYEN!');
  console.log(`Tong danh muc: ${categories.length}`);
  console.log(`Tong sach mau: ${books.length}`);
}

module.exports = initDatabase;
