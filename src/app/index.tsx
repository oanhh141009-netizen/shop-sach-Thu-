import React, { useEffect, useMemo, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import AdminScreen from './AdminScreen';

import {
  View,
  Text,
  TextInput,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Modal,
  Alert,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import { COLORS, books, categories } from '../data';
const BASE_URL = 'http://192.168.1.245:3000';

// Chuẩn hóa ảnh từ MongoDB: URL đầy đủ, đường dẫn /uploads hoặc object { uri }.
const getImageSource = (value: any) => {
  if (!value) return null;
  if (typeof value === 'number') return value;

  const rawUri = typeof value === 'string' ? value : value?.uri;
  if (typeof rawUri === 'string' && rawUri.trim()) {
    let uri = rawUri.trim();
    if (uri.startsWith('/')) uri = `${BASE_URL}${uri}`;
    uri = uri.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i, BASE_URL);
    return { uri };
  }

  return value;
};

// Đọc phản hồi API an toàn: báo rõ khi server trả HTML thay vì JSON.
const readApiJson = async (response: Response, apiName: string) => {
  const responseText = await response.text();

  try {
    return JSON.parse(responseText);
  } catch (error) {
    throw new Error(
      `${apiName} không trả về JSON (HTTP ${response.status}). Nội dung: ${responseText.substring(0, 160)}`
    );
  }
};

const formatMoney = (price: number) =>
  price.toLocaleString('vi-VN') + 'đ';

export default function HomeScreen() {
  const [catalogBooks, setCatalogBooks] = useState<any[]>(books);
  const [adminBooks, setAdminBooks] = useState<any[]>([]);
  const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [productTitle, setProductTitle] = useState('');
  const [productAuthor, setProductAuthor] = useState('');
  const [productPrice, setProductPrice] = useState('');
  const [productSalePrice, setProductSalePrice] = useState('');
  const [productStock, setProductStock] = useState('0');
  const [productPublisher, setProductPublisher] = useState('');
  const [productDescription, setProductDescription] = useState('');
  const [productCoverUrl, setProductCoverUrl] = useState('');
  const [productCategoryId, setProductCategoryId] = useState('1');
  const [search, setSearch] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [category, setCategory] = useState('Tất cả');
  const [sortBy, setSortBy] = useState<'default' | 'priceAsc' | 'priceDesc' | 'bestSelling' | 'newest'>('default');

  const [selectedBook, setSelectedBook] = useState<any>(null);
  const [cartLoaded, setCartLoaded] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [inventory, setInventory] = useState<Record<string, number>>({});
  const [mongoReviews, setMongoReviews] = useState<Record<string, any[]>>({});
  const [mongoQuestions, setMongoQuestions] = useState<Record<string, any[]>>({});
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const [authorFilter, setAuthorFilter] = useState('');
  const [publisherFilter, setPublisherFilter] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [zoomImage, setZoomImage] = useState(false);
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [questionText, setQuestionText] = useState('');
  const [localReviews, setLocalReviews] = useState<Record<string, string[]>>({});
  const [localQuestions, setLocalQuestions] = useState<Record<string, string[]>>({});

  const [cart, setCart] = useState<any[]>([]);
  const [showCart, setShowCart] = useState(false);

  // TRANG THANH TOÁN
  const [showCheckout, setShowCheckout] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerNote, setCustomerNote] = useState('');

  const [paymentMethod, setPaymentMethod] = useState(
    'Thanh toán khi nhận hàng'
  );

  // TÀI KHOẢN
  const [showAccount, setShowAccount] = useState(false);
  const [showAdminScreen, setShowAdminScreen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  const [registeredUser, setRegisteredUser] = useState<any>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [token, setToken] = useState<string | null>(null);
 
  const [accountName, setAccountName] = useState('');
  const [accountPhone, setAccountPhone] = useState('');
  const [accountEmail, setAccountEmail] = useState('');
  const [accountPassword, setAccountPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profileAvatar, setProfileAvatar] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // LỊCH SỬ ĐƠN HÀNG
  const [orders, setOrders] = useState<any[]>([]);
  const [orderTab, setOrderTab] = useState('Tất cả');
  const [activeTab, setActiveTab] = useState('home');
 
  // TẢI GIỎ HÀNG TỪ MONGODB KHI ĐĂNG NHẬP
useEffect(() => {
  if (!token) {
    setCartLoaded(false);
    return;
  }

  let active = true;
  setCartLoaded(false);
  setCart([]);

  fetch(`${BASE_URL}/api/cart`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
    .then(res => res.json())
    .then(result => {
      if (!active) return;

      if (result.success && Array.isArray(result.data)) {
        setCart(result.data);
      }

      setCartLoaded(true);
    })
    .catch(error => {
      console.log('Lỗi tải giỏ hàng:', error);
      if (active) setCartLoaded(true);
    });

  return () => {
    active = false;
  };
}, [token]);

// TỰ ĐỘNG LƯU GIỎ HÀNG LÊN MONGODB
useEffect(() => {
  if (!token || !cartLoaded) return;

  fetch(`${BASE_URL}/api/cart`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ items: cart }),
  })
    .then(res => res.json())
    .then(result => {
      if (!result.success) {
        console.log('Không lưu được giỏ hàng:', result.message);
      }
    })
    .catch(error => console.log('Lỗi lưu giỏ hàng:', error));
}, [cart, token, cartLoaded]);
  const filteredBooks = useMemo(() => {
    let result = catalogBooks.filter((book) => {
      const keyword = search.trim().toLowerCase();
      const matchSearch = !keyword ||
        book.name.toLowerCase().includes(keyword) ||
        book.author.toLowerCase().includes(keyword);
      const matchCategory = category === 'Tất cả' || book.category === category;
      const matchAuthor = !authorFilter.trim() || book.author.toLowerCase().includes(authorFilter.trim().toLowerCase());
      const matchPublisher = !publisherFilter.trim() || (book.publisher || '').toLowerCase().includes(publisherFilter.trim().toLowerCase());
      const matchMin = !minPrice || book.price >= Number(minPrice);
      const matchMax = !maxPrice || book.price <= Number(maxPrice);
      const matchFavorite = !favoriteOnly || favorites.includes(String(book.id));
      return matchSearch && matchCategory && matchAuthor && matchPublisher && matchMin && matchMax && matchFavorite;
    });

    if (sortBy === 'priceAsc') result = [...result].sort((a, b) => a.price - b.price);
    if (sortBy === 'priceDesc') result = [...result].sort((a, b) => b.price - a.price);
    if (sortBy === 'bestSelling') result = [...result].sort((a, b) => b.sold - a.sold);
    if (sortBy === 'newest') result = [...result].sort((a, b) => Number(b.id) - Number(a.id));
    return result;
  }, [catalogBooks, search, category, sortBy, authorFilter, publisherFilter, minPrice, maxPrice, favoriteOnly, favorites]);

  const popularKeywords = ['Nhà Giả Kim', 'Đắc Nhân Tâm', 'Mắt Biếc', 'Kỹ năng sống'];
  const runSearch = (keyword = search) => {
    const value = keyword.trim();
    if (!value) return;
    setSearch(value);
    setSearchHistory((previous) => [value, ...previous.filter((item) => item.toLowerCase() !== value.toLowerCase())].slice(0, 8));
    setShowSearch(true);
  };

  const totalCart = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  // PHÍ VẬN CHUYỂN
  const shippingFee = totalCart >= 150000 ? 0 : 15000;
  const finalTotal = totalCart + shippingFee;

  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  // ĐẾM ĐƠN HÀNG THEO TRẠNG THÁI
  const countOrders = (status: string) => {
    if (status === 'Tất cả') return orders.length;
    return orders.filter((item) => item.status === status).length;
  };

  const isAdmin = currentUser?.role === 'admin';

  const filteredOrders = orders.filter((item) => {
    return orderTab === 'Tất cả' || item.status === orderTab;
  });

  // Lấy ảnh bìa cho sản phẩm trong lịch sử đơn hàng.
  // Một số đơn hàng cũ chỉ lưu bookId và quantity nên cần đối chiếu lại danh mục sách.
  const getOrderProductImage = (product: any) => {
    const directImage =
      product.image ||
      product.coverImage ||
      product.bookImage ||
      (Array.isArray(product.images) ? product.images.find((image: any) => Boolean(image)) : null);

    const productId = String(product.bookId || product.id || product._id || '');
    const productName = String(product.title || product.name || '').trim().toLowerCase();

    const matchedBook = catalogBooks.find((book: any) => {
      const bookIds = [book.id, book.mongoId, book._id, book.seedId]
        .filter((value: any) => value !== undefined && value !== null)
        .map((value: any) => String(value));
      return (productId && bookIds.includes(productId)) ||
        (productName && String(book.title || book.name || '').trim().toLowerCase() === productName);
    });

    const image = directImage || matchedBook?.image || matchedBook?.images?.[0];
    return getImageSource(image);
  };

  const addToCart = (book: any, amount = 1) => {
    const available = stockForBook(book);
    const inCart = cart.find(item => String(item.id) === String(book.id))?.quantity || 0;
    if (available <= 0 || inCart + amount > available) {
      Alert.alert('THƯ UYỂN', available <= 0 ? 'Sách hiện đã hết hàng.' : `Chỉ còn ${Math.max(0, available - inCart)} cuốn có thể mua.`);
      return;
    }
    setCart((previous) => {
      const exists = previous.find((item) => item.id === book.id);

      if (exists) {
        return previous.map((item) =>
          item.id === book.id
            ? { ...item, quantity: item.quantity + amount }
            : item
        );
      }

      return [...previous, { ...book, quantity: amount }];
    });
  };

  const changeCartQuantity = (id: string, amount: number) => {
    setCart((previous) =>
      previous
        .map((item) =>
          item.id === id
            ? { ...item, quantity: item.quantity + amount }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const getUserId = () => String(currentUser?._id || currentUser?.id || '');
  const getUserName = () => String(currentUser?.name || currentUser?.fullName || currentUser?.email || 'Khách hàng');

  // Đồng bộ danh sách sách và tồn kho từ MongoDB
  useEffect(() => {
    loadAdminBooks();
  }, []);

  useEffect(() => {
    if (isAdmin && token) loadAdminBooks();
  }, [isAdmin, token]);

  // Tải danh sách yêu thích theo tài khoản sau khi đăng nhập
  useEffect(() => {
    const userId = getUserId();
    if (!userId) { setFavorites([]); return; }
    fetch(`${BASE_URL}/api/books/user/${encodeURIComponent(userId)}/favorites`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then(response => readApiJson(response, 'API sách yêu thích'))
      .then(result => { if (result.success && Array.isArray(result.data)) setFavorites(result.data.map(String)); })
      .catch(error => console.log('Không tải được yêu thích:', error));
  }, [currentUser, token]);

  const toggleFavorite = async (bookId: string | number) => {
    const userId = getUserId();
    if (!userId) {
      Alert.alert('THƯ UYỂN', 'Bạn vui lòng đăng nhập để lưu sách yêu thích trên MongoDB.');
      setShowAccount(true);
      return;
    }
    const id = String(bookId);
    const next = favorites.includes(id) ? favorites.filter(item => item !== id) : [...favorites, id];
    setFavorites(next);
    try {
      const response = await fetch(`${BASE_URL}/api/books/user/${encodeURIComponent(userId)}/favorites`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ bookIds: next }),
      });
      const result = await readApiJson(response, 'API lưu sách yêu thích');
      if (!response.ok || !result.success) throw new Error(result.message || 'Không lưu được yêu thích');
    } catch (error: any) {
      setFavorites(favorites);
      Alert.alert('THƯ UYỂN', error.message || 'Không thể lưu yêu thích lên MongoDB.');
    }
  };

  const loadBookCommunity = async (book: any) => {
    const id = String(book.id);
    try {
      const [reviewResponse, questionResponse] = await Promise.all([
        fetch(`${BASE_URL}/api/reviews/book/${encodeURIComponent(id)}`),
        fetch(`${BASE_URL}/api/questions/book/${encodeURIComponent(id)}`),
      ]);
      const [reviewResult, questionResult] = await Promise.all([
        readApiJson(reviewResponse, 'API đánh giá'),
        readApiJson(questionResponse, 'API hỏi đáp'),
      ]);

      if (!reviewResponse.ok) {
        throw new Error(reviewResult.message || reviewResult.error || 'Không tải được đánh giá.');
      }

      if (!questionResponse.ok) {
        throw new Error(questionResult.message || questionResult.error || 'Không tải được câu hỏi.');
      }
      if (reviewResult.success) {
        setMongoReviews(prev => ({ ...prev, [id]: reviewResult.reviews || [] }));
      }
      if (questionResult.success) {
        setMongoQuestions(prev => ({ ...prev, [id]: questionResult.questions || [] }));
      }
    } catch (error: any) {
      console.log('Lỗi tải đánh giá và hỏi đáp:', error);
      Alert.alert('THƯ UYỂN', error.message || 'Không tải được phần đánh giá và hỏi đáp.');
    }
  };

  const submitMongoReview = async () => {
    const userId = getUserId();
    if (!userId) {
      Alert.alert('THƯ UYỂN', 'Bạn cần đăng nhập để đánh giá sách.');
      setShowAccount(true);
      return;
    }
    if (!selectedBook || !reviewText.trim()) {
      Alert.alert('THƯ UYỂN', 'Vui lòng nhập nhận xét.');
      return;
    }
    try {
      const response = await fetch(
        `${BASE_URL}/api/reviews/book/${encodeURIComponent(String(selectedBook.id))}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId,
            userName: getUserName(),
            comment: reviewText.trim(),
            rating: reviewRating,
          }),
        }
      );
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || result.error || 'Gửi đánh giá thất bại.');
      }
      setReviewText('');
      setReviewRating(5);
      await loadBookCommunity(selectedBook);
      Alert.alert('THƯ UYỂN', 'Đánh giá đã được lưu!');
    } catch (error: any) {
      Alert.alert('THƯ UYỂN', error.message || 'Không thể gửi đánh giá.');
    }
  };

  const submitMongoQuestion = async () => {
    const userId = getUserId();
    if (!userId) {
      Alert.alert('THƯ UYỂN', 'Bạn cần đăng nhập để đặt câu hỏi.');
      setShowAccount(true);
      return;
    }
    if (!selectedBook || !questionText.trim()) {
      Alert.alert('THƯ UYỂN', 'Vui lòng nhập câu hỏi.');
      return;
    }
    try {
      const response = await fetch(
        `${BASE_URL}/api/questions/book/${encodeURIComponent(String(selectedBook.id))}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId,
            userName: getUserName(),
            content: questionText.trim(),
          }),
        }
      );
      const result = await readApiJson(response, 'API gửi câu hỏi');
      if (!response.ok || !result.success) {
        throw new Error(result.message || result.error || 'Gửi câu hỏi thất bại.');
      }
      setQuestionText('');
      await loadBookCommunity(selectedBook);
      Alert.alert('THƯ UYỂN', 'Câu hỏi đã được lưu!');
    } catch (error: any) {
      Alert.alert('THƯ UYỂN', error.message || 'Không thể gửi câu hỏi.');
    }
  };

  const stockForBook = (book: any) => inventory[String(book?.id)] ?? 0;

  const openBook = (book: any) => {
    setSelectedBook(book);
    setQuantity(1);
    loadBookCommunity(book);
  };

  // ĐĂNG KÝ TÀI KHOẢN
 
// ĐĂNG KÝ TÀI KHOẢN
const handleRegister = async () => {
  if (
    !accountName.trim() ||
    !accountPhone.trim() ||
    !accountEmail.trim() ||
    !accountPassword.trim() ||
    !confirmPassword.trim()
  ) {
    Alert.alert('THƯ UYỂN', 'Vui lòng nhập đầy đủ thông tin!');
    return;
  }

  if (!/^[0-9]{10,11}$/.test(accountPhone.trim())) {
    Alert.alert('THƯ UYỂN', 'Số điện thoại phải có 10 hoặc 11 chữ số!');
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(accountEmail.trim())) {
    Alert.alert('THƯ UYỂN', 'Email không hợp lệ!');
    return;
  }

 if (accountPassword.length < 8) {
  Alert.alert('THƯ UYỂN', 'Mật khẩu cần có ít nhất 8 ký tự!');
    return;
  }

  if (accountPassword !== confirmPassword) {
    Alert.alert('THƯ UYỂN', 'Mật khẩu xác nhận không khớp!');
    return;
  }

  try {
    const response = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: accountName.trim(),
        phone: accountPhone.trim(),
        email: accountEmail.trim().toLowerCase(),
        password: accountPassword,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      Alert.alert('THƯ UYỂN', data.message || 'Đăng ký thất bại!');
      return;
    }

   setCurrentUser(data.user);
setToken(data.token);
setRegisteredUser(null);

    setAccountName('');
    setAccountPhone('');
    setAccountEmail('');
    setAccountPassword('');
    setConfirmPassword('');
    setShowAccount(false);

    Alert.alert('THƯ UYỂN', 'Đăng ký thành công! Tài khoản đã được lưu.');

  } catch (error) {
    console.log('Lỗi đăng ký:', error);
    Alert.alert('THƯ UYỂN', 'Không thể kết nối máy chủ!');
  }
};


  // ĐĂNG NHẬP
  
  // ĐĂNG NHẬP BẰNG TÀI KHOẢN TRONG MONGODB
 
const handleLogin = async () => {
  if (!accountEmail.trim() || !accountPassword.trim()) {
    Alert.alert('THƯ UYỂN', 'Vui lòng nhập email và mật khẩu!');
    return;
  }

  try {
    const response = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: accountEmail.trim().toLowerCase(),
        password: accountPassword,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success || !data.token) {
      Alert.alert('THƯ UYỂN', data.message || 'Đăng nhập thất bại!');
      return;
    }

    setCurrentUser(data.user);
    setToken(data.token);
    fetch(`${BASE_URL}/api/auth/me`, { headers: { Authorization: `Bearer ${data.token}` } })
      .then(res => res.json())
      .then(profile => { if (profile.success && profile.data) setCurrentUser((old: any) => ({ ...old, ...profile.data })); })
      .catch(error => console.log('Không tải được hồ sơ:', error));
    if (data.user?.role === 'admin') {
      fetch(`${BASE_URL}/api/books?limit=50`).then(res => res.json()).then(result => { if (result.success) { /* danh sách được tải lại khi mở trang quản trị */ } }).catch(() => {});
    }
    setAccountPassword('');
    setShowAccount(false);

    // TẢI LỊCH SỬ ĐƠN HÀNG TỪ MONGODB
    try {
      const orderResponse = await fetch(`${BASE_URL}/api/orders/${data.user?.role === 'admin' ? 'admin/all' : 'mine'}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${data.token}`,
          'Content-Type': 'application/json',
        },
      });

      const orderData = await orderResponse.json();

      if (orderResponse.ok && orderData.success) {
        const savedOrders = Array.isArray(orderData.data)
          ? orderData.data
          : [];

        setOrders(
          savedOrders.map((order: any) => ({
            ...order,
            id: String(order._id || order.id),
            date: order.createdAt
              ? new Date(order.createdAt).toLocaleString('vi-VN')
              : order.date || '',
            products: (order.products || []).map((product: any) => ({
              ...product,
              id: String(product.bookId || product.id || ''),
              name: product.title || product.name || '',
            })),
          }))
        );
      } else {
        console.log('Không tải được đơn hàng:', orderData.message);
      }
    } catch (orderError) {
      console.log('Lỗi tải lịch sử đơn hàng:', orderError);
    }

    Alert.alert('THƯ UYỂN', 'Đăng nhập thành công!');
  } catch (error: any) {
    console.log('Lỗi đăng nhập:', error);
    Alert.alert('THƯ UYỂN', error.message || 'Lỗi kết nối máy chủ!');
  }
};

const loadAdminOrders = async () => {
  if (!token || currentUser?.role !== 'admin') return;

  try {
    const response = await fetch(`${BASE_URL}/api/orders/admin/all`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const result = await response.json();
    if (!response.ok || !result.success) {
      throw new Error(result.message || 'Không tải được danh sách đơn hàng.');
    }

    const allOrders = Array.isArray(result.data) ? result.data : [];
    setOrders(allOrders.map((order: any) => ({
      ...order,
      id: String(order._id || order.id),
      date: order.createdAt
        ? new Date(order.createdAt).toLocaleString('vi-VN')
        : order.date || '',
      products: (order.products || []).map((product: any) => ({
        ...product,
        id: String(product.bookId || product.id || ''),
        name: product.title || product.name || '',
      })),
    })));
  } catch (error: any) {
    console.log('Lỗi tải tất cả đơn hàng:', error);
    Alert.alert('THƯ UYỂN', error.message || 'Không tải được đơn hàng.');
  }
};

const handleAdminUpdateOrder = async (orderId: string, status: string) => {
  if (!token || currentUser?.role !== 'admin') return;

  try {
    const response = await fetch(`${BASE_URL}/api/orders/${orderId}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });

    const result = await response.json();
    if (!response.ok || !result.success) {
      throw new Error(result.message || 'Cập nhật trạng thái thất bại.');
    }

    setOrders(previous => previous.map(order =>
      order.id === orderId ? { ...order, status } : order
    ));
    Alert.alert('THƯ UYỂN', `Đã cập nhật đơn hàng: ${status}`);
  } catch (error: any) {
    Alert.alert('THƯ UYỂN', error.message || 'Không thể cập nhật đơn hàng.');
  }
};

// TẢI SÁCH TỪ MONGODB VÀ ĐỒNG BỘ VỚI DANH SÁCH HIỂN THỊ
const loadAdminBooks = async () => {
  try {
    const response = await fetch(`${BASE_URL}/api/books?limit=50`);
    const result = await response.json();
    if (!response.ok || !result.success || !Array.isArray(result.data)) {
      throw new Error(result.message || 'Không tải được sản phẩm.');
    }
    const normalized = result.data.map((item: any) => {
      const seedId = item.seedId !== undefined ? String(item.seedId) : '';
      const id = seedId || String(item._id);
      const categoryName = categories.find((c: any) => String(c.id) === String(item.categoryId))?.name || item.category || 'Văn học';
      const cover = Array.isArray(item.images)
        ? item.images.find((image: any) => Boolean(image))
        : item.image;
      const imageSource = getImageSource(cover);
      return {
        ...item,
        id,
        mongoId: String(item._id),
        name: item.title || item.name || 'Sách chưa đặt tên',
        author: item.author || '',
        category: categoryName,
        price: Number(item.salePrice ?? item.price ?? 0),
        oldPrice: Number(item.price ?? item.salePrice ?? 0),
        sold: Number(item.sold || 0),
        rating: Number(item.rating || 0),
        description: item.description || '',
        publisher: item.publisher || '',
        image: imageSource,
        images: Array.isArray(item.images) ? item.images : (cover ? [cover] : []),
        stock: Number(item.stock || 0),
      };
    });
    setAdminBooks(normalized);
    const bySeed = new Map(normalized.filter((b: any) => b.seedId).map((b: any) => [String(b.seedId), b]));
    const staticUpdated = books.map((base: any) => {
      const saved: any = bySeed.get(String(base.id));
      return saved
        ? {
            ...base,
            ...saved,
            // MongoDB không có ảnh thì giữ ảnh mẫu trong data.js, không ghi đè thành null.
            image: saved.image || getImageSource(base.image),
            images: saved.images?.length ? saved.images : (base.images || []),
            id: String(base.id),
          }
        : { ...base, image: getImageSource(base.image) };
    });
    const extra = normalized.filter((b: any) => !books.some((base: any) => String(base.id) === String(b.seedId || b.id)));
    setCatalogBooks([...staticUpdated, ...extra]);
    const stockMap: Record<string, number> = {};
    normalized.forEach((b: any) => { stockMap[String(b.id)] = Number(b.stock || 0); });
    setInventory(stockMap);
  } catch (error: any) {
    console.log('Lỗi tải sản phẩm:', error);
  }
};

const resetProductForm = () => {
  setEditingBookId(null);
  setProductTitle('');
  setProductAuthor('');
  setProductPrice('');
  setProductSalePrice('');
  setProductStock('0');
  setProductPublisher('');
  setProductDescription('');
  setProductCoverUrl('');
  setProductCategoryId('1');
};

const startEditProduct = (book: any) => {
  setEditingBookId(String(book.mongoId || book._id));
  setProductTitle(String(book.title || book.name || ''));
  setProductAuthor(String(book.author || ''));
  setProductPrice(String(book.oldPrice ?? book.price ?? ''));
  setProductSalePrice(String(book.salePrice ?? book.price ?? ''));
  setProductStock(String(book.stock ?? 0));
  setProductPublisher(String(book.publisher || ''));
  setProductDescription(String(book.description || ''));
  const cover = Array.isArray(book.images) ? book.images[0] : '';
  setProductCoverUrl(typeof cover === 'string' ? cover : '');
  setProductCategoryId(String(book.categoryId || '1'));
};

const saveAdminProduct = async () => {
  if (!token || !isAdmin) return;
  if (!productTitle.trim() || !productAuthor.trim() || !productPrice.trim()) {
    Alert.alert('THƯ UYỂN', 'Nhập tên sách, tác giả và giá bán nhé.');
    return;
  }
  const price = Number(productPrice);
  const salePrice = Number(productSalePrice || productPrice);
  const stock = Number(productStock);
  if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(salePrice) || salePrice < 0 || salePrice > price || !Number.isInteger(stock) || stock < 0) {
    Alert.alert('THƯ UYỂN', 'Giá bán, giá gốc hoặc số lượng chưa hợp lệ.');
    return;
  }
  const payload = {
    title: productTitle.trim(),
    author: productAuthor.trim(),
    price,
    salePrice,
    stock,
    publisher: productPublisher.trim(),
    description: productDescription.trim(),
    categoryId: productCategoryId,
    images: productCoverUrl.trim() ? [productCoverUrl.trim()] : [],
  };
  try {
    const response = await fetch(editingBookId ? `${BASE_URL}/api/books/${editingBookId}` : `${BASE_URL}/api/books`, {
      method: editingBookId ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.message || 'Không lưu được sản phẩm.');
    Alert.alert('THƯ UYỂN', editingBookId ? 'Đã cập nhật sản phẩm!' : 'Đã thêm sản phẩm!');
    resetProductForm();
    await loadAdminBooks();
  } catch (error: any) {
    Alert.alert('THƯ UYỂN', error.message || 'Không thể lưu sản phẩm.');
  }
};

const deleteAdminProduct = (book: any) => {
  const id = String(book.mongoId || book._id || '');
  if (!id || !token) return;
  Alert.alert('Xóa sản phẩm', `Bạn có chắc muốn xóa “${book.title || book.name}”?`, [
    { text: 'Không', style: 'cancel' },
    { text: 'Xóa', style: 'destructive', onPress: async () => {
      try {
        const response = await fetch(`${BASE_URL}/api/books/${id}`, {
          method: 'DELETE', headers: { Authorization: `Bearer ${token}` },
        });
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.message || 'Xóa thất bại.');
        await loadAdminBooks();
        Alert.alert('THƯ UYỂN', 'Đã xóa sản phẩm.');
      } catch (error: any) {
        Alert.alert('THƯ UYỂN', error.message || 'Không thể xóa sản phẩm.');
      }
    } },
  ]);
};

const saveProfile = async () => {
  if (!token) {
    Alert.alert('THƯ UYỂN', 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    return;
  }
  if (isSavingProfile) return;
  if (!profileName.trim() || !profilePhone.trim() || !profileEmail.trim()) {
    Alert.alert('THƯ UYỂN', 'Vui lòng nhập đầy đủ họ tên, số điện thoại và email.');
    return;
  }
  if (!/^[0-9]{10,11}$/.test(profilePhone.trim())) {
    Alert.alert('THƯ UYỂN', 'Số điện thoại phải có 10 hoặc 11 chữ số.');
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileEmail.trim())) {
    Alert.alert('THƯ UYỂN', 'Email không hợp lệ.');
    return;
  }

  setIsSavingProfile(true);
  try {
    const body: any = {
      name: profileName.trim(),
      phone: profilePhone.trim(),
      email: profileEmail.trim().toLowerCase(),
    };
    if (profileAvatar) body.avatar = profileAvatar;

    const response = await fetch(`${BASE_URL}/api/auth/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });
    const result = await readApiJson(response, 'API cập nhật tài khoản');
    if (!response.ok || !result.success) {
      throw new Error(result.message || `Cập nhật thất bại (HTTP ${response.status}).`);
    }

    const updatedUser = result.user || result.data || {};
    setCurrentUser((previous: any) => ({ ...previous, ...updatedUser }));
    setProfileAvatar('');
    setEditingProfile(false);
    Alert.alert('THƯ UYỂN', 'Đã cập nhật thông tin và ảnh đại diện!');
  } catch (error: any) {
    Alert.alert('THƯ UYỂN', error.message || 'Không thể cập nhật tài khoản.');
  } finally {
    setIsSavingProfile(false);
  }
};

const chooseAvatar = async () => {
  try {
    if (!token) {
      Alert.alert('THƯ UYỂN', 'Vui lòng đăng nhập lại để đổi ảnh đại diện.');
      return;
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Cần cấp quyền', 'Hãy cho phép THƯ UYỂN truy cập thư viện ảnh trong phần cài đặt điện thoại.');
      return;
    }

    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'] as any,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.25,
      base64: true,
    });

    if (picked.canceled) return;
    const asset = picked.assets && picked.assets[0];
    if (!asset) {
      Alert.alert('THƯ UYỂN', 'Không đọc được ảnh đã chọn. Vui lòng chọn ảnh khác.');
      return;
    }
    if (!asset.base64) {
      Alert.alert('THƯ UYỂN', 'Ứng dụng không đọc được dữ liệu ảnh. Vui lòng thử chọn ảnh khác.');
      return;
    }

    const mimeType = asset.mimeType || 'image/jpeg';
    const avatarData = `data:${mimeType};base64,${asset.base64}`;
    if (avatarData.length > 8 * 1024 * 1024) {
      Alert.alert('Ảnh quá lớn', 'Vui lòng chọn ảnh có dung lượng nhỏ hơn.');
      return;
    }

    // Chỉ xem trước ảnh; ảnh và thông tin sẽ được lưu cùng lúc khi nhấn LƯU THAY ĐỔI.
    setProfileAvatar(avatarData);
  } catch (error: any) {
    Alert.alert('THƯ UYỂN', error.message || 'Không thể mở thư viện ảnh.');
  }
};

// ĐĂNG XUẤT
const handleLogout = () => {
  setCurrentUser(null);
  setToken('');
  setShowAccount(false);
  setAccountEmail('');
  setAccountPassword('');

  Alert.alert('THƯ UYỂN', 'Bạn đã đăng xuất!');
};
  // LƯU ĐƠN HÀNG
 
const handleOrderSuccess = async () => {
  if (!currentUser || !token) {
    Alert.alert(
      'THƯ UYỂN',
      'Bạn vui lòng đăng nhập trước khi đặt hàng!'
    );
    return;
  }

  try {
    const response = await fetch(`${BASE_URL}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        products: cart.map((item: any) => ({
          id: String(item.id),
          quantity: Number(item.quantity),
        })),
        customerName,
        customerPhone,
        customerAddress,
        customerNote,
        paymentMethod,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      Alert.alert(
        'THƯ UYỂN',
        data.message || 'Đặt hàng thất bại!'
      );
      return;
    }

    const newOrder = {
      ...data.data,
      id: String(data.data._id),
      date: new Date().toLocaleString('vi-VN'),
    };

    setOrders((previous) => [newOrder, ...previous]);

    Alert.alert(
      'Đặt hàng thành công!',
      `Cảm ơn ${customerName} đã mua hàng tại THƯ UYỂN.\nTổng thanh toán: ${formatMoney(data.data.total)}\nĐơn hàng đã được lưu vào MongoDB.`,
      [
        {
          text: 'Hoàn tất',
          onPress: () => {
            setCart([]);
            setCustomerName('');
            setCustomerPhone('');
            setCustomerAddress('');
            setCustomerNote('');
            setPaymentMethod('Thanh toán khi nhận hàng');
            setShowCheckout(false);
          },
        },
      ]
    );

  } catch (error) {
    console.log('Lỗi đặt hàng:', error);

    Alert.alert(
      'THƯ UYỂN',
      'Không thể kết nối máy chủ. Bạn thử lại nhé!'
    );
  }
};


  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* HEADER */}

      <View style={styles.header}>
        <View>
          <Text style={styles.logo}>THƯ UYỂN 📚</Text>
          <Text style={styles.subtitle}>
            KHÔNG GIAN SÁCH • TRI THỨC MỖI NGÀY
          </Text>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.accountIcon}
            onPress={() => {
              setAuthMode('login');
              setShowAccount(true);
            }}
          >
            <Text style={{ fontSize: 22 }}>👤</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cartIcon}
            onPress={() => setShowCart(true)}
          >
            <Text style={{ fontSize: 24 }}>🛒</Text>

            {cartCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{cartCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {activeTab === 'home' && !showSearch && (
        <TouchableOpacity style={styles.searchBox} activeOpacity={0.85} onPress={() => setShowSearch(true)}>
          <Text style={{ fontSize: 18 }}>🔍</Text>
          <Text style={[styles.searchInput, { color: COLORS.muted, paddingTop: 12 }]}>Tìm tên sách, tác giả...</Text>
          <Text style={{ color: COLORS.primary, fontWeight: '700' }}>Tìm</Text>
        </TouchableOpacity>
      )}

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 22 }}>
        {activeTab === 'home' && showSearch ? (
          <View style={styles.searchPage}>
            <View style={styles.searchPageHeader}>
              <TouchableOpacity onPress={() => { setShowSearch(false); setSearch(''); }}>
                <Text style={styles.backSearch}>‹ Trang chủ</Text>
              </TouchableOpacity>
              <Text style={styles.searchPageTitle}>Tìm kiếm sách</Text>
            </View>
            <View style={styles.searchBox}>
              <Text style={{ fontSize: 18 }}>🔍</Text>
              <TextInput autoFocus placeholder="Nhập tên sách hoặc tác giả..." placeholderTextColor={COLORS.muted}
                value={search} onChangeText={setSearch} onSubmitEditing={() => runSearch()} returnKeyType="search" style={styles.searchInput} />
              {search.length > 0 && <TouchableOpacity onPress={() => setSearch('')}><Text style={{ color: COLORS.primary }}>✕</Text></TouchableOpacity>}
              <TouchableOpacity onPress={() => runSearch()}><Text style={styles.searchAction}>Tìm</Text></TouchableOpacity>
            </View>
            {search.trim().length === 0 ? (
              <>
                <View style={styles.searchSectionHead}><Text style={styles.searchSectionTitle}>Từ khóa phổ biến</Text></View>
                <View style={styles.keywordWrap}>{popularKeywords.map((word) => (
                  <TouchableOpacity key={word} style={styles.keywordChip} onPress={() => runSearch(word)}><Text style={styles.keywordText}>⌕  {word}</Text></TouchableOpacity>
                ))}</View>
                {searchHistory.length > 0 && <>
                  <View style={styles.searchSectionHead}><Text style={styles.searchSectionTitle}>Lịch sử tìm kiếm</Text><TouchableOpacity onPress={() => setSearchHistory([])}><Text style={styles.clearHistory}>Xóa tất cả</Text></TouchableOpacity></View>
                  {searchHistory.map((word, index) => <TouchableOpacity key={`${word}-${index}`} style={styles.historyRow} onPress={() => setSearch(word)}><Text style={styles.historyText}>◷  {word}</Text><Text style={styles.historyArrow}>↗</Text></TouchableOpacity>)}
                </>}
              </>
            ) : (
              <>
                <View style={styles.searchSectionHead}><Text style={styles.searchSectionTitle}>Lọc theo danh mục</Text><Text style={styles.resultCount}>{filteredBooks.length} sách</Text></View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
                  {[{ id: 'all', name: 'Tất cả' }, ...categories].map((item) => (
                    <TouchableOpacity key={item.id} style={[styles.filterChip, category === item.name && styles.filterChipActive]} onPress={() => setCategory(item.name)}>
                      <Text style={[styles.filterChipText, category === item.name && styles.filterChipTextActive]}>{item.name}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
                <View style={styles.bookGrid}>{filteredBooks.length ? filteredBooks.map((book) => (
                  <TouchableOpacity key={book.id} style={styles.bookCard} activeOpacity={0.85} onPress={() => openBook(book)}>
                    {getImageSource(book.image) ? <Image source={getImageSource(book.image)} style={styles.bookImage} /> : <View style={[styles.bookImage, { alignItems: 'center', justifyContent: 'center' }]}><Text style={{ fontSize: 34 }}>📖</Text><Text style={{ color: '#927D68', fontSize: 10, marginTop: 6 }}>THƯ UYỂN</Text></View>}
                    <TouchableOpacity style={styles.favoriteBadge} onPress={() => toggleFavorite(book.id)}><Text style={styles.favoriteText}>{favorites.includes(String(book.id)) ? '♥' : '♡'}</Text></TouchableOpacity>
                    <View style={styles.bookInfo}><Text numberOfLines={2} style={styles.bookName}>{book.name}</Text><Text style={styles.bookPrice}>{formatMoney(book.price)}</Text><Text style={styles.discountText}>-{book.oldPrice > book.price ? Math.round((1-book.price/book.oldPrice)*100) : 0}% • Còn hàng theo dữ liệu mẫu</Text><View style={styles.priceRow}><Text style={styles.oldPrice}>{formatMoney(book.oldPrice)}</Text><Text style={styles.sold}>Đã bán {book.sold}</Text></View>
                      <TouchableOpacity style={styles.addButton} onPress={() => { addToCart(book); Alert.alert('THƯ UYỂN', 'Đã thêm sách vào giỏ hàng!'); }}><Text style={styles.addButtonText}>+ Thêm vào giỏ</Text></TouchableOpacity>
                    </View>
                  </TouchableOpacity>
                )) : <Text style={styles.emptyText}>Không tìm thấy sách phù hợp. Thử từ khóa khác nhé!</Text>}</View>
              </>
            )}
          </View>
        ) : activeTab === 'home' ? (
          <>

        {/* BANNER */}

        <View style={styles.banner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerSmall}>
              THƯ UYỂN BOOKSTORE
            </Text>

            <Text style={styles.bannerTitle}>
              Mở sách hay,{'\n'}mở thế giới mới!
            </Text>

            <Text style={styles.bannerDesc}>
              Tuyển chọn những cuốn sách đáng đọc dành cho bạn.
            </Text>

            <TouchableOpacity
              style={styles.bannerButton}
              onPress={() => {
                setCategory('Tất cả');
                setSearch('');
              }}
            >
              <Text style={styles.bannerButtonText}>
                KHÁM PHÁ NGAY →
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.bannerEmoji}>📚</Text>
        </View>

        {/* SÁCH NỔI BẬT */}
        <View style={styles.featuredStrip}>
          <View style={{ flex: 1 }}><Text style={styles.featuredEyebrow}>ĐƯỢC YÊU THÍCH</Text><Text style={styles.featuredTitle}>Những trang sách đáng đọc</Text><Text style={styles.featuredDesc}>Chọn một cuốn sách, bắt đầu hành trình mới.</Text></View>
          <Text style={{ fontSize: 42 }}>🌷</Text>
        </View>

        {/* DANH MỤC */}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Danh mục sách</Text>
          <Text style={styles.seeAll}>Khám phá ›</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryList}
        >
          <TouchableOpacity
            style={styles.categoryItem}
            onPress={() => setCategory('Tất cả')}
          >
            <View
              style={[
                styles.categoryIcon,
                category === 'Tất cả' && styles.categorySelected,
              ]}
            >
              <Text style={{ fontSize: 24 }}>✨</Text>
            </View>
            <Text style={styles.categoryName}>Tất cả</Text>
          </TouchableOpacity>

          {categories.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.categoryItem}
              onPress={() => setCategory(item.name)}
            >
              <View
                style={[
                  styles.categoryIcon,
                  category === item.name && styles.categorySelected,
                ]}
              >
                <Text style={{ fontSize: 24 }}>{item.icon}</Text>
              </View>

              <Text style={styles.categoryName}>
                {item.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* LỌC VÀ SẮP XẾP */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {[{key:'default',label:'Tất cả'},{key:'bestSelling',label:'Bán chạy'},{key:'newest',label:'Sách mới'},{key:'priceAsc',label:'Giá tăng dần'},{key:'priceDesc',label:'Giá giảm dần'}].map((item) => (
            <TouchableOpacity key={item.key} style={[styles.filterChip, sortBy === item.key && styles.filterChipActive]} onPress={() => setSortBy(item.key as any)}><Text style={[styles.filterChipText, sortBy === item.key && styles.filterChipTextActive]}>{item.label}</Text></TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.advancedFilters}>
          <TouchableOpacity style={styles.filterChip} onPress={() => setFavoriteOnly(v => !v)}><Text style={styles.filterChipText}>{favoriteOnly ? '♥ Đang xem yêu thích' : '♡ Chỉ xem yêu thích'}</Text></TouchableOpacity>
          <TextInput value={authorFilter} onChangeText={setAuthorFilter} placeholder="Lọc tác giả" style={styles.filterInput} />
          <TextInput value={publisherFilter} onChangeText={setPublisherFilter} placeholder="Lọc nhà xuất bản" style={styles.filterInput} />
          <View style={styles.priceFilterRow}><TextInput value={minPrice} onChangeText={setMinPrice} keyboardType="numeric" placeholder="Giá từ" style={[styles.filterInput, {flex:1}]} /><TextInput value={maxPrice} onChangeText={setMaxPrice} keyboardType="numeric" placeholder="Đến giá" style={[styles.filterInput, {flex:1}]} /><TouchableOpacity onPress={() => {setMinPrice('');setMaxPrice('');setAuthorFilter('');setPublisherFilter('');setFavoriteOnly(false);}}><Text style={styles.clearHistory}>Xóa lọc</Text></TouchableOpacity></View>
        </View>

        {/* SÁCH BÁN CHẠY */}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {category === 'Tất cả' ? (sortBy === 'bestSelling' ? 'Sách bán chạy 🔥' : sortBy === 'newest' ? 'Sách mới cập nhật ✨' : 'Gợi ý dành cho bạn 💗') : category}
          </Text>
          <Text style={styles.seeAll}>
            {filteredBooks.length} sản phẩm
          </Text>
        </View>

        <View style={styles.bookGrid}>
          {filteredBooks.length > 0 ? (
            filteredBooks.map((book) => (
              <TouchableOpacity
                key={book.id}
                style={styles.bookCard}
                activeOpacity={0.85}
                onPress={() => openBook(book)}
              >
                {book.image ? (
                  <Image source={getImageSource(book.image)} style={styles.bookImage} />
                ) : (
                  <View style={[styles.bookImage, { alignItems: 'center', justifyContent: 'center' }]}><Text style={{ fontSize: 34 }}>📖</Text><Text style={{ color: '#927D68', fontSize: 10, marginTop: 6 }}>THƯ UYỂN</Text></View>
                )}

                <TouchableOpacity style={styles.favoriteBadge} onPress={() => toggleFavorite(book.id)}><Text style={styles.favoriteText}>{favorites.includes(String(book.id)) ? '♥' : '♡'}</Text></TouchableOpacity>
                <View style={styles.bookInfo}>
                  <Text numberOfLines={2} style={styles.bookName}>
                    {book.name}
                  </Text>

                  <Text style={styles.bookPrice}>
                    {formatMoney(book.price)}
                  </Text>
                  <Text style={styles.discountText}>-{book.oldPrice > book.price ? Math.round((1-book.price/book.oldPrice)*100) : 0}% • Còn hàng theo dữ liệu mẫu</Text>

                  <View style={styles.priceRow}>
                    <Text style={styles.oldPrice}>
                      {formatMoney(book.oldPrice)}
                    </Text>

                    <Text style={styles.sold}>
                      Đã bán {book.sold}
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={styles.addButton}
                    onPress={() => {
                      addToCart(book);
                      Alert.alert(
                        'THƯ UYỂN',
                        'Đã thêm sách vào giỏ hàng!'
                      );
                    }}
                  >
                    <Text style={styles.addButtonText}>
                      + Thêm vào giỏ
                    </Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            ))
          ) : (
            <Text style={styles.emptyText}>
              Không tìm thấy sách phù hợp.
            </Text>
          )}
        </View>

        <View style={styles.suggestionPanel}>
          <Text style={styles.suggestionTitle}>Có thể bạn sẽ thích 🌿</Text>
          <Text style={styles.suggestionSubtitle}>Một vài lựa chọn khác từ Thư Uyển</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingVertical: 8 }}>
            {catalogBooks.slice(0, 6).map((book) => <TouchableOpacity key={`suggest-${book.id}`} style={styles.suggestionCard} onPress={() => openBook(book)}>
              <Image source={getImageSource(book.image)} style={styles.suggestionImage} />
              <Text numberOfLines={2} style={styles.suggestionName}>{book.name}</Text>
              <Text style={styles.suggestionPrice}>{formatMoney(book.price)}</Text>
            </TouchableOpacity>)}
          </ScrollView>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerLogo}>THƯ UYỂN 📚</Text>
          <Text style={styles.footerText}>
            Cảm ơn bạn đã ghé thăm cửa hàng!
          </Text>
        </View>

          </>
        ) : activeTab === 'categories' ? (
          <ScrollView
            style={styles.pageContainer}
            contentContainerStyle={{ paddingBottom: 24 }}
            showsVerticalScrollIndicator={false}
          >
            <TouchableOpacity style={styles.pageBackButton} onPress={() => setActiveTab('home')}>
              <Text style={styles.pageBackText}>‹  Quay lại</Text>
            </TouchableOpacity>
            <Text style={styles.pageTitle}>Danh mục sách</Text>
            <Text style={styles.pageSubtitle}>
              Khám phá những cuốn sách theo sở thích của bạn
            </Text>

            <View style={styles.categoryGrid}>
              {categories.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.categoryCard}
                  activeOpacity={0.8}
                  onPress={() => {
                    setCategory(item.name);
                    setSearch('');
                    setActiveTab('home');
                  }}
                >
                  <Text style={styles.categoryCardIcon}>{item.icon}</Text>
                  <Text style={styles.categoryCardName}>{item.name}</Text>
                  <Text style={styles.categoryCardArrow}>Xem sách ›</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={styles.allCategoryButton}
              onPress={() => {
                setCategory('Tất cả');
                setSearch('');
                setActiveTab('home');
              }}
            >
              <Text style={styles.allCategoryButtonText}>Xem tất cả sách</Text>
            </TouchableOpacity>
          </ScrollView>
        ) : activeTab === 'notifications' ? (
          <ScrollView
            style={styles.pageContainer}
            contentContainerStyle={{ paddingBottom: 24 }}
            showsVerticalScrollIndicator={false}
          >
            <TouchableOpacity style={styles.pageBackButton} onPress={() => setActiveTab('home')}>
              <Text style={styles.pageBackText}>‹  Quay lại</Text>
            </TouchableOpacity>
            <Text style={styles.pageTitle}>Thông báo</Text>
            <Text style={styles.pageSubtitle}>
              Những cập nhật mới nhất từ nhà sách Thư Uyển
            </Text>

            <View style={styles.notificationCard}>
              <View style={styles.notificationIcon}>
                <Text style={{ fontSize: 25 }}>📚</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.notificationTitle}>
                  Chào mừng đến với THƯ UYỂN!
                </Text>
                <Text style={styles.notificationText}>
                  Cảm ơn bạn đã ghé thăm nhà sách. Chúc bạn tìm được
                  những cuốn sách thật hay và phù hợp với mình!
                </Text>
                <Text style={styles.notificationTime}>Thông báo cửa hàng</Text>
              </View>
            </View>

            <View style={styles.notificationEmpty}>
              <Text style={{ fontSize: 42 }}>🔔</Text>
              <Text style={styles.notificationEmptyTitle}>
                Bạn đã xem hết thông báo
              </Text>
              <Text style={[styles.notificationText, { textAlign: 'center' }]}>
                Khi có cập nhật mới, thông báo sẽ xuất hiện tại đây.
              </Text>
            </View>
          </ScrollView>
        ) : (
          <View style={styles.pageContainer} />
        )}
      </ScrollView>

      {/* ĐIỀU HƯỚNG DƯỚI */}
      <View style={styles.bottomNav}>
        {[
          { key: 'home', label: 'Trang chủ', icon: '⌂' },
          { key: 'categories', label: 'Danh mục', icon: '▤' },
          { key: 'notifications', label: 'Thông báo', icon: '♧' },
          { key: 'cart', label: 'Giỏ hàng', icon: '▣' },
          { key: 'account', label: 'Tài khoản', icon: '◉' },
        ].map((item) => (
          <TouchableOpacity
            key={item.key}
            style={[styles.bottomNavItem, activeTab === item.key && styles.bottomNavItemActive]}
            activeOpacity={0.75}
            onPress={() => {
              if (item.key === 'home') {
                setActiveTab('home');
                setCategory('Tất cả');
                setSearch('');
              } else if (item.key === 'categories') {
                setActiveTab('categories');
              } else if (item.key === 'notifications') {
                setActiveTab('notifications');
              } else if (item.key === 'cart') {
                setActiveTab('cart');
                setShowCart(true);
              } else if (item.key === 'account') {
                setActiveTab('account');
                setAuthMode('login');
                setShowAccount(true);
              }
            }}
          >
            <Text style={[styles.bottomNavIcon, activeTab === item.key && styles.bottomNavIconActive]}>
              {item.icon}
            </Text>
            <Text style={[styles.bottomNavLabel, activeTab === item.key && styles.bottomNavLabelActive]}>
              {item.label}
            </Text>
            {item.key === 'cart' && cartCount > 0 ? (
              <View style={styles.bottomNavBadge}><Text style={styles.bottomNavBadgeText}>{cartCount}</Text></View>
            ) : null}
          </TouchableOpacity>
        ))}
      </View>

      {/* CHI TIẾT SÁCH */}

      <Modal
        visible={selectedBook !== null}
        animationType="slide"
        onRequestClose={() => setSelectedBook(null)}
      >
        {selectedBook && (
          <SafeAreaView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity
                onPress={() => setSelectedBook(null)}
              >
                <Text style={styles.closeText}>← Quay lại</Text>
              </TouchableOpacity>

              <Text style={styles.modalHeading}>
                Chi tiết sách
              </Text>
            </View>

            <ScrollView>
              <TouchableOpacity activeOpacity={0.9} onPress={() => setZoomImage(true)}>
                <Image source={getImageSource(selectedBook.image)} style={styles.detailImage} />
                <Text style={styles.zoomHint}>Chạm vào ảnh để phóng to 🔍</Text>
              </TouchableOpacity>

              <View style={styles.detailInfo}>
                <Text style={styles.detailName}>
                  {selectedBook.name}
                </Text>

                <Text style={styles.detailPrice}>
                  {formatMoney(selectedBook.price)}
                </Text>

                <Text style={styles.detailOldPrice}>
                  Giá gốc: {formatMoney(selectedBook.oldPrice)}  •  Tiết kiệm {selectedBook.oldPrice > selectedBook.price ? Math.round((1-selectedBook.price/selectedBook.oldPrice)*100) : 0}%
                </Text>
                <Text style={styles.detailText}>Tồn kho: {stockForBook(selectedBook)} cuốn {stockForBook(selectedBook) > 0 ? '• Còn hàng' : '• Tạm hết hàng'}</Text>
                <Text style={styles.detailText}>Nhà xuất bản: {selectedBook.publisher || 'Đang cập nhật'}</Text>
                <TouchableOpacity style={styles.favoriteDetail} onPress={() => toggleFavorite(selectedBook.id)}><Text style={styles.favoriteText}>{favorites.includes(String(selectedBook.id)) ? '♥ Đã yêu thích' : '♡ Thêm vào yêu thích'}</Text></TouchableOpacity>

                <View style={styles.detailStats}>
  <Text>⭐ {selectedBook.rating || '4.8'}/5</Text>
  <Text>Đã bán {selectedBook.sold || 350}</Text>
</View>

                <Text style={styles.detailLabel}>
                  Thông tin sách
                </Text>

                <Text style={styles.detailText}>
                  Tác giả: {selectedBook.author}
                </Text>

                <Text style={styles.detailText}>
                  Danh mục: {selectedBook.category}
                </Text>

                <Text style={styles.detailLabel}>
                  Giới thiệu sách
                </Text>

                <Text style={styles.detailDescription}>
                  {selectedBook.description}
                </Text>

                {/* ĐÁNH GIÁ VÀ NHẬN XÉT */}
                <Text style={styles.detailLabel}>Đánh giá và nhận xét</Text>
                <Text style={styles.detailText}>
                  {(mongoReviews[String(selectedBook.id)] || []).length} đánh giá từ khách hàng
                </Text>
                {(mongoReviews[String(selectedBook.id)] || []).length === 0 ? (
                  <Text style={styles.communityEmpty}>Chưa có đánh giá nào cho sách này.</Text>
                ) : (
                  (mongoReviews[String(selectedBook.id)] || []).map((review, i) => (
                    <View key={String(review._id || i)} style={styles.communityCard}>
                      <Text style={styles.communityName}>{review.userName || 'Khách hàng'}</Text>
                      <Text style={styles.communityStars}>{'⭐'.repeat(Number(review.rating) || 0)}</Text>
                      <Text style={styles.communityContent}>{review.comment || review.content || ''}</Text>
                      <Text style={styles.communityDate}>
                        {review.createdAt ? new Date(review.createdAt).toLocaleDateString('vi-VN') : ''}
                      </Text>
                    </View>
                  ))
                )}
                <Text style={styles.detailText}>Chọn số sao đánh giá:</Text>
                <View style={styles.ratingSelect}>
                  {[1, 2, 3, 4, 5].map(star => (
                    <TouchableOpacity key={star} onPress={() => setReviewRating(star)}>
                      <Text style={{ fontSize: 27, opacity: star <= reviewRating ? 1 : 0.3 }}>⭐</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TextInput
                  value={reviewText}
                  onChangeText={setReviewText}
                  placeholder="Viết nhận xét của bạn..."
                  placeholderTextColor={COLORS.muted}
                  style={styles.reviewInput}
                  multiline
                />
                <TouchableOpacity style={styles.smallAction} onPress={submitMongoReview}>
                  <Text style={styles.smallActionText}>Gửi đánh giá</Text>
                </TouchableOpacity>

                {/* HỎI ĐÁP VỀ SÁCH */}
                <Text style={styles.detailLabel}>Hỏi đáp về sách</Text>
                {(mongoQuestions[String(selectedBook.id)] || []).length === 0 ? (
                  <Text style={styles.communityEmpty}>Chưa có câu hỏi nào về sách này.</Text>
                ) : (
                  (mongoQuestions[String(selectedBook.id)] || []).map((q, i) => (
                    <View key={String(q._id || i)} style={styles.communityCard}>
                      <Text style={styles.communityName}>❓ {q.userName || 'Khách hàng'}</Text>
                      <Text style={styles.communityContent}>{q.content}</Text>
                      {q.answer ? (
                        <View style={styles.answerBox}>
                          <Text style={styles.answerTitle}>💬 Trả lời từ cửa hàng:</Text>
                          <Text style={styles.communityContent}>{q.answer}</Text>
                        </View>
                      ) : (
                        <Text style={styles.communityDate}>Đang chờ cửa hàng trả lời</Text>
                      )}
                    </View>
                  ))
                )}
                <TextInput
                  value={questionText}
                  onChangeText={setQuestionText}
                  placeholder="Bạn muốn hỏi điều gì về sách?"
                  placeholderTextColor={COLORS.muted}
                  style={styles.reviewInput}
                  multiline
                />
                <TouchableOpacity style={styles.smallAction} onPress={submitMongoQuestion}>
                  <Text style={styles.smallActionText}>Gửi câu hỏi</Text>
                </TouchableOpacity>
                <View style={styles.quantityRow}>
                  <Text style={styles.detailLabel}>Số lượng</Text>

                  <View style={styles.quantityControl}>
                    <TouchableOpacity
                      onPress={() =>
                        setQuantity((q) => Math.max(1, q - 1))
                      }
                    >
                      <Text style={styles.quantityButton}>−</Text>
                    </TouchableOpacity>

                    <Text style={styles.quantityNumber}>
                      {quantity}
                    </Text>

                    <TouchableOpacity
                      onPress={() => setQuantity((q) => q + 1)}
                    >
                      <Text style={styles.quantityButton}>+</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <Text style={styles.detailLabel}>Sách tương tự</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {catalogBooks.filter(b => b.id !== selectedBook.id && (b.category === selectedBook.category || b.author === selectedBook.author)).slice(0,5).map(b => <TouchableOpacity key={b.id} style={styles.relatedBook} onPress={() => openBook(b)}><Image source={getImageSource(b.image)} style={styles.relatedImage} /><Text numberOfLines={2} style={styles.relatedName}>{b.name}</Text><Text style={styles.relatedPrice}>{formatMoney(b.price)}</Text></TouchableOpacity>)}
                </ScrollView>

              </View>
            </ScrollView>

            <View style={styles.detailBottom}>
              <TouchableOpacity
                style={styles.detailAdd}
                onPress={() => {
                  addToCart(selectedBook, quantity);
                  setSelectedBook(null);
                  Alert.alert(
                    'THƯ UYỂN',
                    'Đã thêm vào giỏ hàng!'
                  );
                }}
              >
                <Text style={styles.detailButtonText}>
                  Thêm vào giỏ
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.detailBuy}
                onPress={() => {
                  if (!currentUser) {
                    setAuthMode('login');
                    setShowAccount(true);
                    Alert.alert(
                      'THƯ UYỂN',
                      'Vui lòng đăng nhập để mua hàng!'
                    );
                    return;
                  }

                  addToCart(selectedBook, quantity);
                  setSelectedBook(null);
                  setShowCart(true);
                }}
              >
                <Text style={styles.detailButtonText}>
                  Mua ngay
                </Text>
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        )}
      </Modal>

      <Modal visible={zoomImage} transparent animationType="fade" onRequestClose={() => setZoomImage(false)}>
        <TouchableOpacity activeOpacity={1} style={styles.zoomOverlay} onPress={() => setZoomImage(false)}>
          {selectedBook?.image ? <Image source={getImageSource(selectedBook.image)} style={styles.zoomedImage} resizeMode="contain" /> : null}
          <Text style={styles.zoomClose}>Chạm để đóng ✕</Text>
        </TouchableOpacity>
      </Modal>

      {/* GIỎ HÀNG */}

      <Modal
        visible={showCart}
        animationType="slide"
        onRequestClose={() => setShowCart(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowCart(false)}>
              <Text style={styles.closeText}>← Quay lại</Text>
            </TouchableOpacity>

            <Text style={styles.modalHeading}>Giỏ hàng 🛒</Text>
          </View>

          <ScrollView contentContainerStyle={{ padding: 16 }}>
            {cart.length === 0 ? (
              <Text style={styles.emptyCart}>
                Giỏ hàng của bạn đang trống.
              </Text>
            ) : (
              cart.map((item) => (
                <View key={item.id} style={styles.cartItem}>
                  <Image
                    source={getImageSource(item.image)}
                    style={styles.cartImage}
                  />

                  <View style={{ flex: 1 }}>
                    <Text style={styles.cartName}>
                      {item.name}
                    </Text>

                    <Text style={styles.bookPrice}>
                      {formatMoney(item.price)}
                    </Text>

                    <View style={styles.quantityControl}>
                      <TouchableOpacity
                        onPress={() =>
                          changeCartQuantity(item.id, -1)
                        }
                      >
                        <Text style={styles.quantityButton}>−</Text>
                      </TouchableOpacity>

                      <Text style={styles.quantityNumber}>
                        {item.quantity}
                      </Text>

                      <TouchableOpacity
                        onPress={() =>
                          changeCartQuantity(item.id, 1)
                        }
                      >
                        <Text style={styles.quantityButton}>+</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              ))
            )}
          </ScrollView>

          <View style={styles.cartBottom}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Tổng thanh toán</Text>
              <Text style={styles.totalPrice}>
                {formatMoney(totalCart)}
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.checkoutButton,
                cart.length === 0 && { opacity: 0.5 },
              ]}
              disabled={cart.length === 0}
              onPress={() => {
                if (!currentUser) {
                  setShowCart(false);
                  setAuthMode('login');
                  setShowAccount(true);
                  Alert.alert(
                    'THƯ UYỂN',
                    'Vui lòng đăng nhập để đặt hàng!'
                  );
                  return;
                }

                setShowCart(false);
                setShowCheckout(true);
              }}
            >
              <Text style={styles.checkoutText}>
                TIẾN HÀNH ĐẶT HÀNG
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>

      {/* TRANG THANH TOÁN */}

      <Modal
        visible={showCheckout}
        animationType="slide"
        onRequestClose={() => setShowCheckout(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity
              onPress={() => setShowCheckout(false)}
            >
              <Text style={styles.closeText}>← Quay lại</Text>
            </TouchableOpacity>

            <Text style={styles.modalHeading}>Thanh toán</Text>
          </View>

          <ScrollView contentContainerStyle={{ padding: 16 }}>
            <Text style={styles.checkoutTitle}>
              Thông tin nhận hàng
            </Text>

            <TextInput
              style={styles.checkoutInput}
              placeholder="Họ và tên người nhận"
              placeholderTextColor={COLORS.muted}
              value={customerName}
              onChangeText={setCustomerName}
            />

            <TextInput
              style={styles.checkoutInput}
              placeholder="Số điện thoại"
              placeholderTextColor={COLORS.muted}
              keyboardType="phone-pad"
              value={customerPhone}
              onChangeText={setCustomerPhone}
              maxLength={11}
            />

            <TextInput
              style={styles.checkoutInput}
              placeholder="Địa chỉ nhận hàng"
              placeholderTextColor={COLORS.muted}
              value={customerAddress}
              onChangeText={setCustomerAddress}
            />

            <TextInput
              style={[styles.checkoutInput, { height: 85 }]}
              placeholder="Ghi chú (không bắt buộc)"
              placeholderTextColor={COLORS.muted}
              multiline
              value={customerNote}
              onChangeText={setCustomerNote}
            />

            <Text style={styles.checkoutTitle}>
              Phương thức thanh toán
            </Text>

            {[
              'Thanh toán khi nhận hàng',
              'Chuyển khoản ngân hàng',
            ].map((method) => (
              <TouchableOpacity
                key={method}
                style={[
                  styles.paymentOption,
                  paymentMethod === method &&
                    styles.paymentSelected,
                ]}
                onPress={() => setPaymentMethod(method)}
              >
                <Text style={styles.paymentText}>
                  {paymentMethod === method ? '🔘' : '⚪'} {method}
                </Text>
              </TouchableOpacity>
            ))}

            <Text style={styles.checkoutTitle}>
              Sản phẩm đặt mua
            </Text>

            {cart.map((item) => (
              <View key={item.id} style={styles.checkoutProduct}>
                <Image
                  source={getImageSource(item.image)}
                  style={styles.checkoutImage}
                />

                <View style={{ flex: 1 }}>
                  <Text style={styles.cartName}>
                    {item.name}
                  </Text>

                  <Text style={styles.detailText}>
                    Số lượng: {item.quantity}
                  </Text>

                  <Text style={styles.bookPrice}>
                    {formatMoney(item.price * item.quantity)}
                  </Text>
                </View>
              </View>
            ))}

            <Text style={styles.checkoutTitle}>
              Chi tiết thanh toán
            </Text>

            <View style={styles.checkoutTotalRow}>
              <Text style={styles.detailText}>Tiền hàng</Text>
              <Text style={styles.detailText}>
                {formatMoney(totalCart)}
              </Text>
            </View>

            <View style={styles.checkoutTotalRow}>
              <Text style={styles.detailText}>Phí vận chuyển</Text>
              <Text style={styles.detailText}>
                {shippingFee === 0
                  ? 'Miễn phí'
                  : formatMoney(shippingFee)}
              </Text>
            </View>

            <View style={styles.checkoutTotalRow}>
              <Text style={styles.totalLabel}>
                Tổng thanh toán
              </Text>

              <Text style={styles.totalPrice}>
                {formatMoney(finalTotal)}
              </Text>
            </View>
          </ScrollView>

          <View style={styles.cartBottom}>
            <TouchableOpacity
              style={styles.checkoutButton}
              onPress={() => {
                if (
                  !customerName.trim() ||
                  !customerPhone.trim() ||
                  !customerAddress.trim()
                ) {
                  Alert.alert(
                    'THƯ UYỂN',
                    'Vui lòng nhập đầy đủ thông tin nhận hàng!'
                  );
                  return;
                }

                if (
                  !/^[0-9]{10,11}$/.test(customerPhone.trim())
                ) {
                  Alert.alert(
                    'THƯ UYỂN',
                    'Số điện thoại phải có 10 hoặc 11 chữ số!'
                  );
                  return;
                }

                handleOrderSuccess();
              }}
            >
              <Text style={styles.checkoutText}>
                XÁC NHẬN ĐẶT HÀNG
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>

      {/* TRANG TÀI KHOẢN */}

      <Modal
        visible={showAccount}
        animationType="slide"
        onRequestClose={() => setShowAccount(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity
              onPress={() => editingProfile ? setEditingProfile(false) : setShowAccount(false)}
            >
              <Text style={styles.closeText}>← Quay lại</Text>
            </TouchableOpacity>

            <Text style={styles.modalHeading}>{editingProfile ? 'Chỉnh sửa hồ sơ' : 'Tài khoản'}</Text>

            <Text style={{ color: COLORS.primary }}>THƯ</Text>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 30 }}
          >
            {editingProfile ? (
              <View style={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 40 }}>
                <View style={{ alignItems: 'center', marginBottom: 28 }}>
                  <TouchableOpacity onPress={chooseAvatar} activeOpacity={0.85} style={{ alignItems: 'center' }}>
                    {profileAvatar || currentUser?.avatar ? (
                      <Image source={{ uri: profileAvatar || currentUser.avatar }} style={{ width: 112, height: 112, borderRadius: 56, borderWidth: 3, borderColor: COLORS.lightPink }} />
                    ) : (
                      <View style={{ width: 112, height: 112, borderRadius: 56, backgroundColor: COLORS.lightPink, alignItems: 'center', justifyContent: 'center' }}>
                        <Text style={{ fontSize: 54 }}>👤</Text>
                      </View>
                    )}
                    <Text style={{ color: COLORS.primary, fontWeight: '800', marginTop: 10 }}>📷 Thay đổi ảnh đại diện</Text>
                  </TouchableOpacity>
                </View>

                <View style={{ backgroundColor: '#FFFFFF', borderRadius: 18, padding: 18, borderWidth: 1, borderColor: COLORS.border }}>
                  <Text style={{ color: COLORS.dark, fontSize: 16, fontWeight: '900', marginBottom: 18 }}>Thông tin cá nhân</Text>

                  <Text style={{ color: COLORS.dark, fontWeight: '700', marginBottom: 7 }}>Họ và tên</Text>
                  <TextInput style={styles.checkoutInput} placeholder="Nhập họ và tên" placeholderTextColor={COLORS.muted} value={profileName} onChangeText={setProfileName} />

                  <Text style={{ color: COLORS.dark, fontWeight: '700', marginBottom: 7, marginTop: 8 }}>Số điện thoại</Text>
                  <TextInput style={styles.checkoutInput} placeholder="Nhập số điện thoại" placeholderTextColor={COLORS.muted} keyboardType="phone-pad" maxLength={11} value={profilePhone} onChangeText={setProfilePhone} />

                  <Text style={{ color: COLORS.dark, fontWeight: '700', marginBottom: 7, marginTop: 8 }}>Email</Text>
                  <TextInput style={styles.checkoutInput} placeholder="Nhập email" placeholderTextColor={COLORS.muted} keyboardType="email-address" autoCapitalize="none" value={profileEmail} onChangeText={setProfileEmail} />
                </View>

                <TouchableOpacity disabled={isSavingProfile} style={[styles.authButton, { marginTop: 24, paddingVertical: 16, opacity: isSavingProfile ? 0.6 : 1 }]} onPress={saveProfile}>
                  <Text style={styles.authButtonText}>{isSavingProfile ? 'ĐANG LƯU...' : 'LƯU THAY ĐỔI'}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setEditingProfile(false)} style={{ padding: 15, alignItems: 'center' }}>
                  <Text style={{ color: COLORS.muted, fontWeight: '700' }}>Hủy chỉnh sửa</Text>
                </TouchableOpacity>
              </View>
            ) : currentUser ? (
              <View>
                {/* THÔNG TIN NGƯỜI DÙNG */}

                <View style={styles.profileHeader}>
                  <TouchableOpacity style={styles.profileAvatar} onPress={chooseAvatar} activeOpacity={0.8}>
                    {currentUser.avatar ? (
                      <Image source={{ uri: currentUser.avatar }} style={{ width: 58, height: 58, borderRadius: 29 }} />
                    ) : (
                      <Text style={{ fontSize: 38 }}>👤</Text>
                    )}
                    <Text style={{ fontSize: 9, color: '#76543F', marginTop: 2 }}>Đổi ảnh</Text>
                  </TouchableOpacity>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.profileName}>
                      {currentUser.name}
                    </Text>

                    <Text style={styles.profileEmail}>
                      {currentUser.email}
                    </Text>

                    <Text style={styles.profilePhone}>
                      {currentUser.phone}
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() => {
                      setProfileName(String(currentUser.name || ''));
                      setProfilePhone(String(currentUser.phone || ''));
                      setProfileEmail(String(currentUser.email || ''));
                      setProfileAvatar('');
                      setEditingProfile(true);
                    }}
                    style={{ padding: 8 }}
                  >
                    <Text style={{ color: COLORS.primary, fontWeight: '800' }}>Sửa</Text>
                  </TouchableOpacity>
                </View>

                {isAdmin && (
                  <TouchableOpacity
                    style={{ marginHorizontal: 16, marginTop: 12, marginBottom: 8, backgroundColor: COLORS.primary, padding: 15, borderRadius: 12 }}
                    onPress={() => setShowAdminScreen(true)}
                  >
                    <Text style={{ color: '#FFFFFF', fontWeight: '900', textAlign: 'center' }}>⚙️ MỞ TRANG QUẢN TRỊ</Text>
                  </TouchableOpacity>
                )}

                {/* ĐƠN MUA */}

                <View style={styles.accountSection}>
                  <View style={styles.accountSectionHeader}>
                    <Text style={styles.accountSectionTitle}>
                      Đơn mua của tôi
                    </Text>

                    <TouchableOpacity
                      onPress={() => setOrderTab('Tất cả')}
                    >
                      <Text style={styles.accountSeeAll}>
                        Xem tất cả ›
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.orderStatusRow}>
                    <TouchableOpacity
                      style={styles.orderStatusItem}
                      onPress={() => setOrderTab('Chờ xác nhận')}
                    >
                      <View style={styles.orderIcon}>
                        <Text style={{ fontSize: 23 }}>🧾</Text>
                        {countOrders('Chờ xác nhận') > 0 && (
                          <View style={styles.orderBadge}>
                            <Text style={styles.orderBadgeText}>
                              {countOrders('Chờ xác nhận')}
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.orderStatusText}>
                        Chờ xác nhận
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.orderStatusItem}
                      onPress={() => setOrderTab('Đang xử lý')}
                    >
                      <View style={styles.orderIcon}>
                        <Text style={{ fontSize: 23 }}>📦</Text>
                        {countOrders('Đang xử lý') > 0 && (
                          <View style={styles.orderBadge}>
                            <Text style={styles.orderBadgeText}>
                              {countOrders('Đang xử lý')}
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.orderStatusText}>
                        Đang xử lý
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.orderStatusItem}
                      onPress={() => setOrderTab('Đang giao')}
                    >
                      <View style={styles.orderIcon}>
                        <Text style={{ fontSize: 23 }}>🚚</Text>
                        {countOrders('Đang giao') > 0 && (
                          <View style={styles.orderBadge}>
                            <Text style={styles.orderBadgeText}>
                              {countOrders('Đang giao')}
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.orderStatusText}>
                        Đang giao
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.orderStatusItem}
                      onPress={() => setOrderTab('Đã giao')}
                    >
                      <View style={styles.orderIcon}>
                        <Text style={{ fontSize: 23 }}>⭐</Text>
                        {countOrders('Đã giao') > 0 && (
                          <View style={styles.orderBadge}>
                            <Text style={styles.orderBadgeText}>
                              {countOrders('Đã giao')}
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.orderStatusText}>
                        Đã giao
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* LỊCH SỬ ĐƠN HÀNG CỦA KHÁCH */}

                {!isAdmin && <View style={styles.accountSection}>
                  <View style={styles.accountSectionHeader}>
                    <Text style={styles.accountSectionTitle}>
                      {isAdmin ? 'QUẢN LÝ TẤT CẢ ĐƠN HÀNG' : 'Lịch sử mua hàng'}
                    </Text>
                    {isAdmin ? (
                      <TouchableOpacity onPress={loadAdminOrders}>
                        <Text style={styles.accountSeeAll}>↻ Làm mới</Text>
                      </TouchableOpacity>
                    ) : (
                      <Text style={styles.accountSeeAll}>
                        {orders.length} đơn hàng
                      </Text>
                    )}
                  </View>

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.orderTabs}
                  >
                    {[
                      'Tất cả',
                      'Chờ xác nhận',
                      'Đang xử lý',
                      'Đang giao',
                      'Đã giao',
                      'Đã hủy',
                    ].map((tab) => (
                      <TouchableOpacity
                        key={tab}
                        style={[
                          styles.orderTab,
                          orderTab === tab && styles.orderTabSelected,
                        ]}
                        onPress={() => setOrderTab(tab)}
                      >
                        <Text
                          style={[
                            styles.orderTabText,
                            orderTab === tab &&
                              styles.orderTabTextSelected,
                          ]}
                        >
                          {tab}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>

                  {filteredOrders.length === 0 ? (
                    <View style={styles.noOrder}>
                      <Text style={{ fontSize: 45 }}>📚</Text>
                      <Text style={styles.noOrderTitle}>
                        Chưa có đơn hàng
                      </Text>
                      <Text style={styles.noOrderText}>
                        Những đơn hàng bạn đặt sẽ xuất hiện ở đây.
                      </Text>
                    </View>
                  ) : (
                    filteredOrders.map((order) => (
                      <View
                        key={order.id}
                        style={styles.orderCard}
                      >
                        <View style={styles.orderCardHeader}>
                          <Text style={styles.orderCode}>
                            Đơn hàng #{order.id.slice(-6)}
                          </Text>

                          <Text style={styles.orderStatusLabel}>
                            {order.status}
                          </Text>
                        </View>

                        {order.products.map(
                          (product: any, index: number) => (
                            <View
                            key={`${product.bookId || product.id}-${index}`}
                              style={styles.orderProduct}
                            >
                              <Image
                                source={getOrderProductImage(product)}
                                style={styles.orderProductImage}
                              />

                              <View style={{ flex: 1 }}>
                                <Text
                                  style={styles.orderProductName}
                                  numberOfLines={2}
                                >
                                {product.title || product.name}
                                </Text>

                                <Text style={styles.orderProductQuantity}>
                                  x{product.quantity}
                                </Text>
                              </View>

                              <Text style={styles.orderProductPrice}>
                                {formatMoney(
                                  product.price * product.quantity
                                )}
                              </Text>
                            </View>
                          )
                        )}

                        <View style={styles.orderCardFooter}>
                          <Text style={styles.orderDate}>
                            {order.date}
                          </Text>

                          <Text style={styles.orderTotal}>
                            Tổng: {formatMoney(order.total)}
                          </Text>
                        </View>

                        <Text style={styles.orderAddress}>
                          📍 {order.customerAddress}
                        </Text>

                        <Text style={styles.orderPayment}>
                          Thanh toán: {order.paymentMethod}
                        </Text>

                        {isAdmin && (
                          <View style={{ marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#E8DED1' }}>
                            <Text style={styles.orderAddress}>
                              Người nhận: {order.customerName || 'Chưa có tên'}
                            </Text>
                            <Text style={styles.orderAddress}>
                              Điện thoại: {order.customerPhone || 'Chưa có số điện thoại'}
                            </Text>
                            {order.customerNote ? (
                              <Text style={styles.orderAddress}>
                                Ghi chú: {order.customerNote}
                              </Text>
                            ) : null}

                            {order.status === 'Chờ xác nhận' && (
                              <TouchableOpacity
                                style={{ backgroundColor: COLORS.primary, padding: 11, borderRadius: 10, marginTop: 10 }}
                                onPress={() => handleAdminUpdateOrder(order.id, 'Đang xử lý')}
                              >
                                <Text style={{ color: '#FFFFFF', textAlign: 'center', fontWeight: '800' }}>
                                  XÁC NHẬN ĐƠN HÀNG
                                </Text>
                              </TouchableOpacity>
                            )}

                            {order.status === 'Đang xử lý' && (
                              <TouchableOpacity
                                style={{ backgroundColor: COLORS.primary, padding: 11, borderRadius: 10, marginTop: 10 }}
                                onPress={() => handleAdminUpdateOrder(order.id, 'Đang giao')}
                              >
                                <Text style={{ color: '#FFFFFF', textAlign: 'center', fontWeight: '800' }}>
                                  CHUYỂN SANG ĐANG GIAO
                                </Text>
                              </TouchableOpacity>
                            )}

                            {order.status === 'Đang giao' && (
                              <TouchableOpacity
                                style={{ backgroundColor: '#397A56', padding: 11, borderRadius: 10, marginTop: 10 }}
                                onPress={() => handleAdminUpdateOrder(order.id, 'Đã giao')}
                              >
                                <Text style={{ color: '#FFFFFF', textAlign: 'center', fontWeight: '800' }}>
                                  XÁC NHẬN ĐÃ GIAO
                                </Text>
                              </TouchableOpacity>
                            )}

                            {order.status !== 'Đã giao' && order.status !== 'Đã hủy' && (
                              <TouchableOpacity
                                style={{ padding: 10, borderRadius: 10, marginTop: 6, borderWidth: 1, borderColor: '#B34E55' }}
                                onPress={() => Alert.alert(
                                  'Hủy đơn hàng',
                                  'Bạn có chắc muốn hủy đơn này không?',
                                  [
                                    { text: 'Không', style: 'cancel' },
                                    { text: 'Hủy đơn', style: 'destructive', onPress: () => handleAdminUpdateOrder(order.id, 'Đã hủy') },
                                  ]
                                )}
                              >
                                <Text style={{ color: '#B34E55', textAlign: 'center', fontWeight: '700' }}>
                                  HỦY ĐƠN
                                </Text>
                              </TouchableOpacity>
                            )}
                          </View>
                        )}
                      </View>
                    ))
                  )}
                </View>

                }

                {/* TIỆN ÍCH TÀI KHOẢN */}

                <View style={styles.accountSection}>
                  <Text style={styles.accountSectionTitle}>
                    Tiện ích của tôi
                  </Text>

                  <TouchableOpacity
                    style={styles.accountMenuItem}
                    onPress={() => {
                      Alert.alert(
                        'Địa chỉ nhận hàng',
                        'Địa chỉ gần nhất của bạn:\n' +
                          (orders[0]?.customerAddress ||
                            'Bạn chưa có địa chỉ nhận hàng.')
                      );
                    }}
                  >
                    <Text style={styles.accountMenuIcon}>📍</Text>
                    <Text style={styles.accountMenuText}>
                      Địa chỉ nhận hàng
                    </Text>
                    <Text style={styles.accountMenuArrow}>›</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.accountMenuItem}
                    onPress={() => {
                      Alert.alert(
                        'Sách đã mua',
                        `Bạn đã đặt ${orders.reduce(
                          (total, order) =>
                            total +
                            order.products.reduce(
                              (sum: number, product: any) =>
                                sum + product.quantity,
                              0
                            ),
                          0
                        )} cuốn sách.`
                      );
                    }}
                  >
                    <Text style={styles.accountMenuIcon}>📚</Text>
                    <Text style={styles.accountMenuText}>
                      Sách đã mua
                    </Text>
                    <Text style={styles.accountMenuArrow}>›</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.accountMenuItem}
                    onPress={() =>
                      Alert.alert(
                        'Trung tâm hỗ trợ',
                        'THƯ UYỂN luôn sẵn sàng hỗ trợ bạn!'
                      )
                    }
                  >
                    <Text style={styles.accountMenuIcon}>💬</Text>
                    <Text style={styles.accountMenuText}>
                      Trung tâm hỗ trợ
                    </Text>
                    <Text style={styles.accountMenuArrow}>›</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.accountMenuItem}
                    onPress={() =>
                      Alert.alert(
                        'Thông tin tài khoản',
                        `Họ tên: ${currentUser.name}\nSố điện thoại: ${currentUser.phone}\nEmail: ${currentUser.email}`
                      )
                    }
                  >
                    <Text style={styles.accountMenuIcon}>⚙️</Text>
                    <Text style={styles.accountMenuText}>
                      Cài đặt tài khoản
                    </Text>
                    <Text style={styles.accountMenuArrow}>›</Text>
                  </TouchableOpacity>
                </View>

                {/* THÔNG TIN TÀI KHOẢN */}

                <View style={styles.accountSection}>
                  <Text style={styles.accountSectionTitle}>
                    Thông tin cá nhân
                  </Text>

                  <View style={styles.accountInfo}>
                    <Text style={styles.accountLabel}>
                      Họ và tên
                    </Text>
                    <Text style={styles.accountValue}>
                      {currentUser.name}
                    </Text>

                    <Text style={styles.accountLabel}>
                      Số điện thoại
                    </Text>
                    <Text style={styles.accountValue}>
                      {currentUser.phone}
                    </Text>

                    <Text style={styles.accountLabel}>Email</Text>
                    <Text style={styles.accountValue}>
                      {currentUser.email}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.logoutButton}
                  onPress={handleLogout}
                >
                  <Text style={styles.logoutText}>
                    ĐĂNG XUẤT
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={{ padding: 20 }}>
                <View style={styles.authBanner}>
                  <Text style={styles.authBannerEmoji}>📚</Text>
                  <Text style={styles.authBannerTitle}>
                    Chào mừng đến THƯ UYỂN
                  </Text>
                  <Text style={styles.authBannerText}>
                    Đăng nhập để mua sách và theo dõi đơn hàng của bạn.
                  </Text>
                </View>

                <View style={styles.authSwitch}>
                  <TouchableOpacity
                    style={[
                      styles.authTab,
                      authMode === 'login' &&
                        styles.authTabSelected,
                    ]}
                    onPress={() => setAuthMode('login')}
                  >
                    <Text
                      style={[
                        styles.authTabText,
                        authMode === 'login' &&
                          styles.authTabTextSelected,
                      ]}
                    >
                      Đăng nhập
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.authTab,
                      authMode === 'register' &&
                        styles.authTabSelected,
                    ]}
                    onPress={() => setAuthMode('register')}
                  >
                    <Text
                      style={[
                        styles.authTabText,
                        authMode === 'register' &&
                          styles.authTabTextSelected,
                      ]}
                    >
                      Đăng ký
                    </Text>
                  </TouchableOpacity>
                </View>

                {authMode === 'register' && (
                  <>
                    <TextInput
                      style={styles.checkoutInput}
                      placeholder="Họ và tên"
                      placeholderTextColor={COLORS.muted}
                      value={accountName}
                      onChangeText={setAccountName}
                    />

                    <TextInput
                      style={styles.checkoutInput}
                      placeholder="Số điện thoại"
                      placeholderTextColor={COLORS.muted}
                      keyboardType="phone-pad"
                      maxLength={11}
                      value={accountPhone}
                      onChangeText={setAccountPhone}
                    />
                  </>
                )}

                <TextInput
                  style={styles.checkoutInput}
                  placeholder="Email"
                  placeholderTextColor={COLORS.muted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={accountEmail}
                  onChangeText={setAccountEmail}
                />

                <TextInput
                  style={styles.checkoutInput}
                  placeholder="Mật khẩu"
                  placeholderTextColor={COLORS.muted}
                  secureTextEntry
                  value={accountPassword}
                  onChangeText={setAccountPassword}
                />

                {authMode === 'register' && (
                  <TextInput
                    style={styles.checkoutInput}
                    placeholder="Xác nhận mật khẩu"
                    placeholderTextColor={COLORS.muted}
                    secureTextEntry
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                  />
                )}

                <TouchableOpacity
                  style={styles.authButton}
                  onPress={
                    authMode === 'login'
                      ? handleLogin
                      : handleRegister
                  }
                >
                  <Text style={styles.authButtonText}>
                    {authMode === 'login'
                      ? 'ĐĂNG NHẬP'
                      : 'ĐĂNG KÝ TÀI KHOẢN'}
                  </Text>
                </TouchableOpacity>

                <Text style={styles.authHint}>
                  {authMode === 'login'
                    ? 'Chưa có tài khoản? Chọn mục Đăng ký nhé!'
                    : 'Đã có tài khoản? Chọn mục Đăng nhập nhé!'}
                </Text>
              </View>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {showAdminScreen && (
        <AdminScreen
          token={token}
          isAdmin={isAdmin}
          onClose={() => setShowAdminScreen(false)}
        />
      )}

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  discountText: { color: '#A65D45', fontSize: 10, fontWeight: '800', marginTop: 3 },
  favoriteBadge: { position: 'absolute', right: 9, top: 9, zIndex: 3, backgroundColor: '#FFFCF7', width: 34, height: 34, borderRadius: 18, alignItems: 'center', justifyContent: 'center', elevation: 3 },
  favoriteText: { color: '#B34E55', fontSize: 21, fontWeight: '900' },
  favoriteDetail: { alignSelf: 'flex-start', paddingVertical: 8, paddingHorizontal: 12, backgroundColor: '#F7E8E5', borderRadius: 18, marginTop: 8 },
  advancedFilters: { marginHorizontal: 16, marginTop: 8, padding: 11, backgroundColor: '#FFFCF7', borderRadius: 14, borderWidth: 1, borderColor: '#E8DED1', gap: 8 },
  filterInput: { backgroundColor: '#F8F4ED', borderWidth: 1, borderColor: '#E8DED1', borderRadius: 10, paddingHorizontal: 11, paddingVertical: 8, color: '#493B30', fontSize: 12 },
  priceFilterRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  zoomHint: { textAlign: 'center', color: '#A18B78', fontSize: 11, marginTop: -4, marginBottom: 10 },
  detailStock: { color: '#4C8055', fontWeight: '700' },
  reviewInput: { borderWidth: 1, borderColor: '#E8DED1', borderRadius: 11, padding: 10, minHeight: 42, marginTop: 8, color: '#493B30', backgroundColor: '#FFFCF7' },
  smallAction: { alignSelf: 'flex-end', marginTop: 7, backgroundColor: '#8B684E', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  smallActionText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  userReview: { color: '#594332', fontSize: 12, padding: 9, backgroundColor: '#F5EDE4', borderRadius: 9, marginTop: 6 },
  communityCard: { backgroundColor: '#FFF8F5', borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, padding: 12, marginTop: 9 },
  communityName: { fontSize: 14, fontWeight: '700', color: COLORS.dark, marginBottom: 5 },
  communityStars: { fontSize: 16, marginBottom: 6 },
  communityContent: { fontSize: 14, color: COLORS.text, lineHeight: 21 },
  communityDate: { fontSize: 11, color: COLORS.muted, marginTop: 7 },
  communityEmpty: { fontSize: 13, color: COLORS.muted, marginTop: 8, marginBottom: 5 },
  ratingSelect: { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 10 },
  answerBox: { backgroundColor: '#F8F0EA', borderRadius: 8, padding: 10, marginTop: 10 },
  answerTitle: { fontSize: 13, fontWeight: '700', color: COLORS.primary, marginBottom: 5 },
  relatedBook: { width: 105, marginRight: 10, padding: 7, backgroundColor: '#FFFCF7', borderRadius: 11, borderWidth: 1, borderColor: '#E8DED1' },
  relatedImage: { width: '100%', height: 105, resizeMode: 'contain', backgroundColor: '#F3EBDD', borderRadius: 7 },
  relatedName: { fontSize: 11, color: '#493B30', fontWeight: '700', marginTop: 5, minHeight: 30 },
  relatedPrice: { color: '#A65D45', fontWeight: '800', fontSize: 11, marginTop: 4 },
  zoomOverlay: { flex: 1, backgroundColor: '#000000EE', justifyContent: 'center', alignItems: 'center', padding: 20 },
  zoomedImage: { width: '100%', height: '82%' },
  zoomClose: { color: '#FFFFFF', marginTop: 15, fontSize: 14, fontWeight: '700' },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#FFFCF7',
    borderTopWidth: 1,
    borderTopColor: '#E8DED1',
    paddingTop: 8,
    paddingBottom: 8,
    paddingHorizontal: 7,
    elevation: 12,
    shadowColor: '#594332',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
  },
  bottomNavItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 54,
    marginHorizontal: 3,
    borderRadius: 16,
    position: 'relative',
  },
  bottomNavItemActive: {
    backgroundColor: '#EDE3D5',
    borderWidth: 1,
    borderColor: '#DCCAB5',
  },
  bottomNavIcon: {
    color: '#A18B78',
    fontSize: 23,
    fontWeight: '700',
    lineHeight: 27,
  },
  bottomNavIconActive: {
    color: '#76543F',
  },
  bottomNavLabel: {
    color: '#A18B78',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 3,
  },
  bottomNavLabelActive: {
    color: '#594332',
    fontWeight: '800',
  },
  bottomNavBadge: {
    position: 'absolute',
    top: -2,
    right: 15,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 4,
    borderRadius: 5,
    backgroundColor: '#B84035',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomNavBadgeText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800' },
  container: {
    flex: 1,
    backgroundColor: '#F8F4ED',
  },
  header: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: '#FFFCF7',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#EDE3D5',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logo: {
    fontSize: 23,
    fontWeight: '900',
    color: '#654832',
    letterSpacing: 1.2,
  },
  subtitle: {
    fontSize: 9,
    color: '#927D68',
    letterSpacing: 1.1,
    marginTop: 3,
  },
  accountIcon: {
    backgroundColor: '#F3EBDD',
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartIcon: {
    backgroundColor: '#F3EBDD',
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    right: -5,
    top: -5,
    backgroundColor: '#A65D42',
    minWidth: 19,
    height: 19,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: 'bold',
  },
  searchBox: {
    marginHorizontal: 16,
    marginVertical: 10,
    backgroundColor: '#FFFCF7',
    borderRadius: 16,
    paddingHorizontal: 15,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#E8DED1',
  },
  searchInput: { flex: 1, fontSize: 13, color: COLORS.text },
  searchPage: { flex: 1, paddingBottom: 28 },
  searchPageHeader: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 4 },
  backSearch: { color: COLORS.primary, fontSize: 15, fontWeight: '700' },
  searchPageTitle: { color: COLORS.text, fontSize: 22, fontWeight: '900', marginTop: 12 },
  searchAction: { color: COLORS.primary, fontWeight: '800', paddingLeft: 4 },
  searchSectionHead: { marginHorizontal: 17, marginTop: 20, marginBottom: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  searchSectionTitle: { color: COLORS.text, fontSize: 16, fontWeight: '800' },
  resultCount: { color: COLORS.muted, fontSize: 12 },
  keywordWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, paddingHorizontal: 16 },
  keywordChip: {
    backgroundColor: '#F2E7E0',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E8DED1',
  },
  keywordText: { color: COLORS.dark, fontSize: 12, fontWeight: '600' },
  historyRow: { marginHorizontal: 17, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: COLORS.border, flexDirection: 'row', justifyContent: 'space-between' },
  historyText: { color: COLORS.text, fontSize: 13 },
  historyArrow: { color: COLORS.muted },
  clearHistory: { color: COLORS.primary, fontSize: 12, fontWeight: '700' },
  featuredStrip: {
    marginHorizontal: 16,
    marginTop: 5,
    padding: 17,
    borderRadius: 20,
    backgroundColor: '#F2E5DD',
    flexDirection: 'row',
    alignItems: 'center',
  },
  featuredEyebrow: { color: COLORS.primary, fontSize: 9, fontWeight: '900', letterSpacing: 1.2 },
  featuredTitle: { color: COLORS.dark, fontSize: 17, fontWeight: '900', marginTop: 5 },
  featuredDesc: { color: COLORS.muted, fontSize: 11, marginTop: 4 },
  filterRow: { paddingHorizontal: 15, gap: 8, paddingVertical: 5 },
  filterChip: {
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#F1E9E3',
    borderWidth: 1,
    borderColor: '#E8DED1',
  },
  filterChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterChipText: { color: COLORS.dark, fontSize: 11, fontWeight: '700' },
  filterChipTextActive: { color: '#FFFFFF' },
  suggestionPanel: { marginTop: 22, paddingHorizontal: 16 },
  suggestionTitle: { color: COLORS.dark, fontSize: 17, fontWeight: '900' },
  suggestionSubtitle: { color: COLORS.muted, fontSize: 11, marginTop: 4 },
  suggestionCard: {
    width: 118,
    backgroundColor: '#FFFCF7',
    padding: 9,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E8DED1',
  },
  suggestionImage: {
    width: '100%',
    height: 116,
    resizeMode: 'contain',
    backgroundColor: '#F3EBDD',
    borderRadius: 11,
  },
  suggestionName: { color: COLORS.text, fontSize: 11, fontWeight: '700', marginTop: 7, minHeight: 30 },
  suggestionPrice: { color: COLORS.primary, fontSize: 11, fontWeight: '900', marginTop: 4 },
  banner: {
    backgroundColor: '#76543F',
    margin: 16,
    borderRadius: 22,
    padding: 21,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 185,
  },
  bannerSmall: {
    color: '#D9B28A',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  bannerTitle: {
    color: COLORS.white,
    fontSize: 24,
    fontWeight: '900',
    marginTop: 8,
  },
  bannerDesc: {
    color: '#F1E6D8',
    fontSize: 11,
    marginTop: 7,
  },
  bannerButton: {
    backgroundColor: '#E7D5BD',
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 13,
    alignSelf: 'flex-start',
    marginTop: 13,
  },
  bannerButtonText: {
    color: '#654832',
    fontSize: 11,
    fontWeight: 'bold',
  },
  bannerEmoji: {
    fontSize: 60,
    marginLeft: 5,
  },
  sectionHeader: {
    marginHorizontal: 17,
    marginTop: 20,
    marginBottom: 13,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#654832',
  },
  seeAll: {
    fontSize: 12,
    color: '#A65D42',
  },
  categoryList: {
    paddingHorizontal: 12,
    gap: 17,
  },
  categoryItem: {
    alignItems: 'center',
    width: 67,
  },
  categoryIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: '#EDE3D5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  categorySelected: {
    borderWidth: 2,
    borderColor: '#A65D42',
    backgroundColor: '#E7D5BD',
  },
  categoryName: {
    color: COLORS.text,
    fontSize: 11,
    marginTop: 7,
  },
  reviewCard: {
    width: 165,
    marginLeft: 16,
    backgroundColor: '#FFFCF7',
    borderRadius: 16,
    overflow: 'hidden',
    paddingBottom: 10,
    borderWidth: 1,
    borderColor: '#E8DED1',
  },
  reviewImage: {
    width: '100%',
    height: 105,
  },
  playButton: {
    position: 'absolute',
    top: 32,
    left: 67,
    backgroundColor: '#00000066',
    width: 40,
    height: 40,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: COLORS.text,
    marginHorizontal: 9,
    marginTop: 8,
  },
  reviewLikes: {
    fontSize: 10,
    color: COLORS.muted,
    marginHorizontal: 9,
    marginTop: 5,
  },
  pageContainer: {
    flex: 1,
    padding: 18,
    backgroundColor: '#F8F4ED',
  },
  pageBackButton: {
    alignSelf: 'flex-start',
    paddingVertical: 9,
    paddingHorizontal: 14,
    marginBottom: 16,
    backgroundColor: '#EFE4D6',
    borderRadius: 20,
  },
  pageBackText: { color: '#79543D', fontSize: 13, fontWeight: '800' },
  pageTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#654832',
    marginBottom: 7,
  },
  pageSubtitle: {
    fontSize: 13,
    color: COLORS.muted,
    lineHeight: 19,
    marginBottom: 20,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  categoryCard: {
    width: '48%',
    minHeight: 145,
    padding: 17,
    justifyContent: 'center',
    backgroundColor: '#FFFCF7',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E8DED1',
    elevation: 2,
    shadowColor: '#594332',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  categoryCardIcon: {
    fontSize: 30,
    marginBottom: 10,
  },
  categoryCardName: {
    color: COLORS.dark,
    fontSize: 14,
    fontWeight: '800',
  },
  categoryCardArrow: {
    color: COLORS.primary,
    fontSize: 11,
    marginTop: 8,
  },
  allCategoryButton: {
    marginTop: 20,
    padding: 15,
    alignItems: 'center',
    backgroundColor: '#76543F',
    borderRadius: 15,
  },
  allCategoryButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  notificationCard: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    backgroundColor: '#FFFCF7',
    borderRadius: 19,
    borderWidth: 1,
    borderColor: '#E8DED1',
  },
  notificationIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F8F0EA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationTitle: {
    color: COLORS.dark,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 7,
  },
  notificationText: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 19,
  },
  notificationTime: {
    color: COLORS.primary,
    fontSize: 10,
    marginTop: 9,
  },
  notificationEmpty: {
    alignItems: 'center',
    padding: 24,
    marginTop: 18,
  },
  notificationEmptyTitle: {
    color: COLORS.dark,
    fontSize: 15,
    fontWeight: '800',
    marginTop: 12,
    marginBottom: 7,
  },
  bookGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    rowGap: 14,
  },
  bookCard: {
    width: '48%',
    backgroundColor: '#FFFCF7',
    borderRadius: 19,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E8DED1',
    elevation: 2,
    shadowColor: '#594332',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  bookImage: {
    width: '100%',
    height: 190,
    resizeMode: 'contain',
    backgroundColor: '#F3EBDD',
    padding: 10,
  },
  bookInfo: {
    padding: 12,
    paddingTop: 11,
  },
  bookName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#493B30',
    height: 38,
    lineHeight: 18,
  },
  bookPrice: {
    fontSize: 16,
    fontWeight: '900',
    color: '#A65D45',
    marginTop: 8,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 5,
  },
  oldPrice: {
    fontSize: 10,
    color: '#A18B78',
    textDecorationLine: 'line-through',
  },
  sold: {
    fontSize: 9,
    color: COLORS.muted,
  },
  addButton: {
    backgroundColor: '#76543F',
    borderRadius: 13,
    padding: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  addButtonText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: 'bold',
  },
  emptyText: {
    color: COLORS.muted,
    textAlign: 'center',
    width: '100%',
    padding: 25,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 25,
  },
  footerLogo: {
    color: '#A65D42',
    fontSize: 18,
    fontWeight: '900',
  },
  footerText: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 5,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#F8F4ED',
  },
  modalHeader: {
    minHeight: 58,
    paddingHorizontal: 17,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFCF7',
    borderBottomWidth: 1,
    borderBottomColor: '#E8DED1',
  },
  closeText: {
    color: '#A65D42',
    fontSize: 14,
    fontWeight: 'bold',
  },
  modalHeading: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: 'bold',
  },
  detailImage: {
    width: '100%',
    height: 310,
    resizeMode: 'contain',
    backgroundColor: '#F3EBDD',
  },
  detailInfo: {
    padding: 20,
    backgroundColor: '#FFFCF7',
    margin: 14,
    borderRadius: 20,
  },
  detailName: {
    color: COLORS.text,
    fontSize: 23,
    fontWeight: 'bold',
  },
  detailPrice: {
    color: '#A65D42',
    fontSize: 24,
    fontWeight: '900',
    marginTop: 12,
  },
  detailOldPrice: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 5,
  },
  detailStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingVertical: 15,
  },
  detailLabel: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 17,
    marginBottom: 8,
  },
  detailText: {
    color: COLORS.muted,
    fontSize: 14,
    marginTop: 5,
  },
  detailDescription: {
    color: COLORS.text,
    fontSize: 14,
    lineHeight: 23,
  },
  quantityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  quantityControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    marginTop: 8,
  },
  quantityButton: {
    color: '#A65D42',
    fontSize: 22,
    fontWeight: 'bold',
  },
  quantityNumber: {
    color: COLORS.text,
    fontSize: 16,
  },
  detailBottom: {
    flexDirection: 'row',
    padding: 14,
    gap: 11,
    backgroundColor: '#FFFCF7',
    borderTopWidth: 1,
    borderTopColor: '#E8DED1',
  },
  detailAdd: {
    flex: 1,
    backgroundColor: '#E8DCCB',
    padding: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  detailBuy: {
    flex: 1,
    backgroundColor: '#76543F',
    padding: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  detailButtonText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 13,
  },
  emptyCart: {
    textAlign: 'center',
    color: COLORS.muted,
    marginTop: 100,
    fontSize: 15,
  },
  cartItem: {
    flexDirection: 'row',
    backgroundColor: '#FFFCF7',
    padding: 13,
    borderRadius: 17,
    marginBottom: 13,
    gap: 12,
    borderWidth: 1,
    borderColor: '#E8DED1',
  },
  cartImage: {
    width: 88,
    height: 112,
    borderRadius: 11,
    resizeMode: 'contain',
    backgroundColor: '#F3EBDD',
  },
  cartName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: 'bold',
  },
  cartBottom: {
    padding: 17,
    backgroundColor: '#FFFCF7',
    borderTopWidth: 1,
    borderTopColor: '#E8DED1',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  totalLabel: {
    color: COLORS.text,
    fontWeight: 'bold',
  },
  totalPrice: {
    color: '#A65D42',
    fontSize: 18,
    fontWeight: '900',
  },
  checkoutButton: {
    backgroundColor: '#76543F',
    padding: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  checkoutText: {
    color: COLORS.white,
    fontWeight: 'bold',
  },

  // STYLES TRANG THANH TOÁN

  checkoutTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: 'bold',
    marginTop: 18,
    marginBottom: 12,
  },
  checkoutInput: {
    backgroundColor: '#FFFCF7',
    borderWidth: 1,
    borderColor: '#E2DED7',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    fontSize: 14,
    color: COLORS.text,
  },
  paymentOption: {
    backgroundColor: '#FFFCF7',
    padding: 15,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2DED7',
    marginBottom: 10,
  },
  paymentSelected: {
    borderColor: '#A65D42',
    backgroundColor: '#F4E5E0',
  },
  paymentText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '600',
  },
  checkoutProduct: {
    flexDirection: 'row',
    backgroundColor: '#FFFCF7',
    padding: 12,
    borderRadius: 15,
    marginBottom: 11,
    gap: 12,
    borderWidth: 1,
    borderColor: '#E8DED1',
  },
  checkoutImage: {
    width: 68,
    height: 88,
    borderRadius: 9,
    resizeMode: 'contain',
    backgroundColor: '#F3EBDD',
  },
  checkoutTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },

  // STYLES TÀI KHOẢN CŨ

  accountAvatar: {
    width: 90,
    height: 90,
    borderRadius: 50,
    backgroundColor: '#E8E3DA',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: 25,
  },
  accountWelcome: {
    color: '#A65D42',
    fontSize: 23,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 20,
  },
  accountSubtitle: {
    color: COLORS.muted,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 25,
  },
  accountInfo: {
    backgroundColor: '#FFFCF7',
    padding: 18,
    borderRadius: 17,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#E8DED1',
  },
  accountLabel: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 12,
  },
  accountValue: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: 5,
  },
  authSwitch: {
    flexDirection: 'row',
    backgroundColor: '#EFE4D6',
    borderRadius: 14,
    padding: 4,
    marginBottom: 20,
  },
  authTab: {
    flex: 1,
    padding: 12,
    alignItems: 'center',
    borderRadius: 11,
  },
  authTabSelected: {
    backgroundColor: COLORS.white,
  },
  authTabText: {
    color: COLORS.muted,
    fontWeight: '600',
  },
  authTabTextSelected: {
    color: '#A65D42',
    fontWeight: 'bold',
  },
  authButton: {
    backgroundColor: '#76543F',
    padding: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  authButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: 'bold',
  },
  authHint: {
    color: COLORS.muted,
    textAlign: 'center',
    fontSize: 12,
    marginTop: 18,
  },
  logoutButton: {
    backgroundColor: '#A65D42',
    padding: 15,
    borderRadius: 6,
    alignItems: 'center',
    marginTop: 25,
    marginHorizontal: 20,
  },
  logoutText: {
    color: COLORS.white,
    fontWeight: 'bold',
  },

  // STYLES GIAO DIỆN TÀI KHOẢN MỚI

  profileHeader: {
    backgroundColor: '#76543F',
    padding: 21,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
  },
  profileAvatar: {
    width: 76,
    height: 76,
    borderRadius: 40,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileName: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '900',
  },
  profileEmail: {
    color: '#F1E6D8',
    fontSize: 12,
    marginTop: 5,
  },
  profilePhone: {
    color: '#F1E6D8',
    fontSize: 12,
    marginTop: 3,
  },
  accountSection: {
    backgroundColor: '#FFFCF7',
    marginTop: 12,
    paddingVertical: 17,
    paddingHorizontal: 16,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#E8DED1',
  },
  accountSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  accountSectionTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '900',
  },
  accountSeeAll: {
    color: '#A65D42',
    fontSize: 12,
  },
  orderStatusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  orderStatusItem: {
    flex: 1,
    alignItems: 'center',
  },
  orderIcon: {
    width: 48,
    height: 48,
    backgroundColor: '#F3EBDD',
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderBadge: {
    position: 'absolute',
    right: -5,
    top: -5,
    backgroundColor: '#A65D42',
    minWidth: 18,
    height: 18,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  orderBadgeText: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: 'bold',
  },
  orderStatusText: {
    color: COLORS.text,
    fontSize: 10,
    textAlign: 'center',
    marginTop: 8,
  },
  orderTabs: {
    gap: 8,
    paddingBottom: 15,
  },
  orderTab: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: '#F3EBDD',
    borderWidth: 1,
    borderColor: '#E2DED7',
  },
  orderTabSelected: {
    backgroundColor: '#A65D42',
    borderColor: '#A65D42',
  },
  orderTabText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '600',
  },
  orderTabTextSelected: {
    color: COLORS.white,
  },
  noOrder: {
    alignItems: 'center',
    paddingVertical: 26,
    backgroundColor: '#F3EBDD',
    borderRadius: 17,
  },
  noOrderTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: 10,
  },
  noOrderText: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 5,
    textAlign: 'center',
  },
  orderCard: {
    backgroundColor: '#FFFCF7',
    borderRadius: 17,
    padding: 13,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: '#E8DED1',
  },
  orderCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: 10,
    marginBottom: 10,
  },
  orderCode: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: 'bold',
  },
  orderStatusLabel: {
    color: '#A65D42',
    fontSize: 11,
    fontWeight: 'bold',
  },
  orderProduct: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  orderProductImage: {
    width: 58,
    height: 70,
    borderRadius: 9,
    resizeMode: 'contain',
    backgroundColor: '#E8E3DA',
  },
  orderProductName: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: 'bold',
  },
  orderProductQuantity: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 5,
  },
  orderProductPrice: {
    color: '#A65D42',
    fontSize: 11,
    fontWeight: 'bold',
  },
  orderCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
    marginTop: 3,
  },
  orderDate: {
    color: COLORS.muted,
    fontSize: 10,
  },
  orderTotal: {
    color: '#A65D42',
    fontSize: 12,
    fontWeight: '900',
  },
  orderAddress: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 10,
  },
  orderPayment: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 5,
  },
  accountMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  accountMenuIcon: {
    fontSize: 20,
    width: 38,
  },
  accountMenuText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 13,
  },
  accountMenuArrow: {
    color: COLORS.muted,
    fontSize: 22,
  },
  authBanner: {
    backgroundColor: '#76543F',
    borderRadius: 20,
    padding: 23,
    alignItems: 'center',
    marginBottom: 22,
  },
  authBannerEmoji: {
    fontSize: 42,
  },
  authBannerTitle: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '900',
    marginTop: 10,
    textAlign: 'center',
  },
  authBannerText: {
    color: '#F1E6D8',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 19,
  },
});