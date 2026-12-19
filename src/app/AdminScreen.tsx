import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { COLORS } from '../data';

const BASE_URL = 'http://10.95.133.180:3000';
const money = (value: number) => Number(value || 0).toLocaleString('vi-VN') + 'đ';

type Props = {
  token: string | null;
  isAdmin: boolean;
  onClose: () => void;
};

export default function AdminScreen({ token, isAdmin, onClose }: Props) {
  const [tab, setTab] = useState<'books' | 'orders'>('books');
  const [adminBooks, setAdminBooks] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [price, setPrice] = useState('');
  const [salePrice, setSalePrice] = useState('');
  const [stock, setStock] = useState('0');
  const [publisher, setPublisher] = useState('');
  const [description, setDescription] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [categoryId, setCategoryId] = useState('1');
  const [orderFilter, setOrderFilter] = useState('Tất cả');

  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  const loadBooks = useCallback(async () => {
    try {
      const response = await fetch(`${BASE_URL}/api/books?limit=100`, { headers });
      const result = await response.json();
      if (!response.ok || !result.success || !Array.isArray(result.data)) {
        throw new Error(result.message || 'Không tải được danh sách sách.');
      }
      setAdminBooks(result.data.map((item: any) => ({
        ...item,
        mongoId: String(item._id),
        title: item.title || item.name || '',
        salePrice: Number(item.salePrice ?? item.price ?? 0),
        price: Number(item.price ?? 0),
        stock: Number(item.stock ?? 0),
        imageUrl: Array.isArray(item.images) ? item.images[0] : item.image,
      })));
    } catch (error: any) {
      Alert.alert('THƯ UYỂN', error.message || 'Không tải được sách.');
    }
  }, [token]);

  const loadOrders = useCallback(async () => {
    try {
      const response = await fetch(`${BASE_URL}/api/orders/admin/all`, { headers });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || 'Không tải được đơn hàng.');
      setOrders((Array.isArray(result.data) ? result.data : []).map((order: any) => ({
        ...order,
        id: String(order._id || order.id),
        date: order.createdAt ? new Date(order.createdAt).toLocaleString('vi-VN') : order.date || '',
        products: (order.products || []).map((product: any) => ({
          ...product,
          name: product.title || product.name || '',
        })),
      })));
    } catch (error: any) {
      Alert.alert('THƯ UYỂN', error.message || 'Không tải được đơn hàng.');
    }
  }, [token]);

  useEffect(() => {
    if (isAdmin && token) {
      loadBooks();
      loadOrders();
    }
  }, [isAdmin, token, loadBooks, loadOrders]);

  const resetForm = () => {
    setEditingId(null); setTitle(''); setAuthor(''); setPrice(''); setSalePrice('');
    setStock('0'); setPublisher(''); setDescription(''); setCoverUrl(''); setCategoryId('1');
  };

  const editBook = (book: any) => {
    setEditingId(String(book.mongoId || book._id));
    setTitle(String(book.title || ''));
    setAuthor(String(book.author || ''));
    setPrice(String(book.price ?? ''));
    setSalePrice(String(book.salePrice ?? book.price ?? ''));
    setStock(String(book.stock ?? 0));
    setPublisher(String(book.publisher || ''));
    setDescription(String(book.description || ''));
    setCoverUrl(String(book.imageUrl || ''));
    setCategoryId(String(book.categoryId || '1'));
    setTab('books');
  };

  const saveBook = async () => {
    if (!token || !title.trim() || !author.trim() || !price.trim()) {
      Alert.alert('THƯ UYỂN', 'Nhập tên sách, tác giả và giá gốc.'); return;
    }
    const numericPrice = Number(price);
    const numericSale = Number(salePrice || price);
    const numericStock = Number(stock);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0 || !Number.isFinite(numericSale) || numericSale < 0 || numericSale > numericPrice || !Number.isInteger(numericStock) || numericStock < 0) {
      Alert.alert('THƯ UYỂN', 'Giá hoặc số lượng tồn kho không hợp lệ.'); return;
    }
    const payload = {
      title: title.trim(), author: author.trim(), price: numericPrice,
      salePrice: numericSale, stock: numericStock, publisher: publisher.trim(),
      description: description.trim(), categoryId, images: coverUrl.trim() ? [coverUrl.trim()] : [],
    };
    try {
      const response = await fetch(editingId ? `${BASE_URL}/api/books/${editingId}` : `${BASE_URL}/api/books`, {
        method: editingId ? 'PUT' : 'POST', headers, body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || 'Không lưu được sách.');
      Alert.alert('THƯ UYỂN', editingId ? 'Đã cập nhật sách.' : 'Đã thêm sách.');
      resetForm(); await loadBooks();
    } catch (error: any) {
      Alert.alert('THƯ UYỂN', error.message || 'Không thể lưu sách.');
    }
  };

  const deleteBook = (book: any) => {
    Alert.alert('Xóa sách', `Bạn chắc chắn muốn xóa “${book.title}”?`, [
      { text: 'Không', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: async () => {
        try {
          const response = await fetch(`${BASE_URL}/api/books/${book.mongoId}`, { method: 'DELETE', headers });
          const result = await response.json();
          if (!response.ok || !result.success) throw new Error(result.message || 'Xóa sách thất bại.');
          await loadBooks(); Alert.alert('THƯ UYỂN', 'Đã xóa sách.');
        } catch (error: any) { Alert.alert('THƯ UYỂN', error.message || 'Không thể xóa sách.'); }
      } },
    ]);
  };

  const updateOrder = async (id: string, status: string) => {
    try {
      const response = await fetch(`${BASE_URL}/api/orders/${id}/status`, {
        method: 'PUT', headers, body: JSON.stringify({ status }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || 'Cập nhật đơn hàng thất bại.');
      setOrders(previous => previous.map(item => item.id === id ? { ...item, status } : item));
      Alert.alert('THƯ UYỂN', `Đã cập nhật: ${status}`);
    } catch (error: any) { Alert.alert('THƯ UYỂN', error.message || 'Không thể cập nhật đơn hàng.'); }
  };

  if (!isAdmin || !token) return null;

  const filteredOrders = orders.filter(order => orderFilter === 'Tất cả' || order.status === orderFilter);
  const input = (placeholder: string, value: string, change: (value: string) => void, numeric = false) => (
    <TextInput style={s.input} placeholder={placeholder} placeholderTextColor="#927F70" value={value} onChangeText={change} keyboardType={numeric ? 'numeric' : 'default'} />
  );

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={s.container}>
        <View style={s.header}>
          <TouchableOpacity onPress={onClose}><Text style={s.back}>← Quay lại</Text></TouchableOpacity>
          <Text style={s.heading}>QUẢN TRỊ THƯ UYỂN</Text>
          <Text style={s.brand}>📚</Text>
        </View>
        <View style={s.tabs}>
          <TouchableOpacity style={[s.tab, tab === 'books' && s.tabActive]} onPress={() => setTab('books')}><Text style={[s.tabText, tab === 'books' && s.tabTextActive]}>📚 Quản lý sách</Text></TouchableOpacity>
          <TouchableOpacity style={[s.tab, tab === 'orders' && s.tabActive]} onPress={() => setTab('orders')}><Text style={[s.tabText, tab === 'orders' && s.tabTextActive]}>📦 Quản lý đơn hàng</Text></TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
          {tab === 'books' ? <>
            <View style={s.sectionHead}><Text style={s.sectionTitle}>{editingId ? 'SỬA THÔNG TIN SÁCH' : 'THÊM SÁCH MỚI'}</Text><TouchableOpacity onPress={loadBooks}><Text style={s.refresh}>↻ Làm mới</Text></TouchableOpacity></View>
            {input('Tên sách', title, setTitle)}
            {input('Tác giả', author, setAuthor)}
            {input('Giá gốc (VNĐ)', price, setPrice, true)}
            {input('Giá bán (VNĐ)', salePrice, setSalePrice, true)}
            {input('Số lượng tồn kho', stock, setStock, true)}
            {input('Nhà xuất bản', publisher, setPublisher)}
            {input('Mã danh mục (1 đến 11)', categoryId, setCategoryId, true)}
            {input('Link ảnh bìa (https://...)', coverUrl, setCoverUrl)}
            <TextInput style={[s.input, s.multiline]} placeholder="Mô tả sách" placeholderTextColor="#927F70" value={description} onChangeText={setDescription} multiline />
            <TouchableOpacity style={s.primaryButton} onPress={saveBook}><Text style={s.primaryButtonText}>{editingId ? 'LƯU THAY ĐỔI' : 'THÊM SÁCH VÀO KHO'}</Text></TouchableOpacity>
            {editingId && <TouchableOpacity style={s.cancelButton} onPress={resetForm}><Text style={s.cancelText}>HỦY SỬA</Text></TouchableOpacity>}
            <Text style={s.sectionTitle}>DANH SÁCH SÁCH ({adminBooks.length})</Text>
            {adminBooks.map(book => <View key={book.mongoId} style={s.bookRow}>
              {book.imageUrl ? <Image source={{ uri: book.imageUrl }} style={s.bookImage} /> : <View style={[s.bookImage, s.noImage]}><Text>📚</Text></View>}
              <View style={s.bookInfo}><Text style={s.bookTitle}>{book.title}</Text><Text style={s.muted}>{book.author}</Text><Text style={s.bookPrice}>{money(book.salePrice)} • Kho: {book.stock}</Text></View>
              <TouchableOpacity onPress={() => editBook(book)} style={s.smallAction}><Text style={s.editText}>Sửa</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => deleteBook(book)} style={s.smallAction}><Text style={s.deleteText}>Xóa</Text></TouchableOpacity>
            </View>)}
          </> : <>
            <View style={s.sectionHead}><Text style={s.sectionTitle}>TẤT CẢ ĐƠN HÀNG ({orders.length})</Text><TouchableOpacity onPress={loadOrders}><Text style={s.refresh}>↻ Làm mới</Text></TouchableOpacity></View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              {['Tất cả', 'Chờ xác nhận', 'Đang xử lý', 'Đang giao', 'Đã giao', 'Đã hủy'].map(status => <TouchableOpacity key={status} onPress={() => setOrderFilter(status)} style={[s.filter, orderFilter === status && s.filterActive]}><Text style={[s.filterText, orderFilter === status && s.filterTextActive]}>{status}</Text></TouchableOpacity>)}
            </ScrollView>
            {filteredOrders.map(order => <View key={order.id} style={s.orderCard}>
              <View style={s.orderTop}><Text style={s.orderCode}>Đơn #{order.id.slice(-6)}</Text><Text style={s.status}>{order.status}</Text></View>
              <Text style={s.detail}>Khách hàng: {order.customerName || 'Chưa có tên'}</Text>
              <Text style={s.detail}>Điện thoại: {order.customerPhone || 'Chưa có số điện thoại'}</Text>
              <Text style={s.detail}>Địa chỉ: {order.customerAddress || 'Chưa có địa chỉ'}</Text>
              {order.customerNote ? <Text style={s.detail}>Ghi chú: {order.customerNote}</Text> : null}
              {(order.products || []).map((product: any, index: number) => <View key={`${product.bookId || product.id || index}`} style={s.productLine}><Text style={s.detail} numberOfLines={2}>{product.name} × {product.quantity}</Text><Text style={s.detail}>{money(Number(product.price || 0) * Number(product.quantity || 0))}</Text></View>)}
              <Text style={s.detail}>Thanh toán: {order.paymentMethod || 'Chưa rõ'}</Text>
              <Text style={s.detail}>Ngày đặt: {order.date}</Text>
              <Text style={s.total}>Tổng tiền: {money(order.total)}</Text>
              {order.status === 'Chờ xác nhận' && <TouchableOpacity style={s.primaryButton} onPress={() => updateOrder(order.id, 'Đang xử lý')}><Text style={s.primaryButtonText}>XÁC NHẬN ĐƠN</Text></TouchableOpacity>}
              {order.status === 'Đang xử lý' && <TouchableOpacity style={s.primaryButton} onPress={() => updateOrder(order.id, 'Đang giao')}><Text style={s.primaryButtonText}>CHUYỂN SANG ĐANG GIAO</Text></TouchableOpacity>}
              {order.status === 'Đang giao' && <TouchableOpacity style={s.deliveredButton} onPress={() => updateOrder(order.id, 'Đã giao')}><Text style={s.primaryButtonText}>XÁC NHẬN ĐÃ GIAO</Text></TouchableOpacity>}
              {order.status !== 'Đã giao' && order.status !== 'Đã hủy' && <TouchableOpacity style={s.cancelButton} onPress={() => Alert.alert('Hủy đơn hàng', 'Bạn chắc chắn muốn hủy đơn này?', [{ text: 'Không', style: 'cancel' }, { text: 'Hủy đơn', style: 'destructive', onPress: () => updateOrder(order.id, 'Đã hủy') }])}><Text style={s.deleteText}>HỦY ĐƠN HÀNG</Text></TouchableOpacity>}
            </View>)}
            {filteredOrders.length === 0 && <Text style={s.empty}>Không có đơn hàng trong mục này.</Text>}
          </>}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F4ED' },
  header: { minHeight: 54, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FFFCF7', borderBottomWidth: 1, borderBottomColor: '#E8DED1' },
  back: { color: '#76543F', fontWeight: '700' }, heading: { color: '#493B30', fontWeight: '900', fontSize: 15 }, brand: { color: '#76543F' },
  tabs: { flexDirection: 'row', padding: 12, gap: 8, backgroundColor: '#FFFCF7' },
  tab: { flex: 1, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#E8DED1', alignItems: 'center' }, tabActive: { backgroundColor: '#76543F', borderColor: '#76543F' }, tabText: { color: '#76543F', fontWeight: '800', fontSize: 12 }, tabTextActive: { color: '#FFFFFF' },
  content: { padding: 16, paddingBottom: 40 }, sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }, sectionTitle: { color: '#493B30', fontWeight: '900', fontSize: 14, marginBottom: 10 }, refresh: { color: '#A65D45', fontWeight: '800' },
  input: { backgroundColor: '#FFFCF7', borderWidth: 1, borderColor: '#E8DED1', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, marginBottom: 9, color: '#493B30' }, multiline: { minHeight: 85, textAlignVertical: 'top' },
  primaryButton: { backgroundColor: '#76543F', borderRadius: 10, padding: 13, alignItems: 'center', marginTop: 7 }, primaryButtonText: { color: '#FFFFFF', fontWeight: '900' }, cancelButton: { borderWidth: 1, borderColor: '#B34E55', borderRadius: 10, padding: 12, alignItems: 'center', marginTop: 8 }, cancelText: { color: '#B34E55', fontWeight: '800' }, deliveredButton: { backgroundColor: '#397A56', borderRadius: 10, padding: 13, alignItems: 'center', marginTop: 8 },
  bookRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#E8DED1', gap: 7 }, bookImage: { width: 48, height: 62, borderRadius: 6 }, noImage: { backgroundColor: '#EDE3D7', alignItems: 'center', justifyContent: 'center' }, bookInfo: { flex: 1 }, bookTitle: { color: '#493B30', fontWeight: '800' }, muted: { color: '#927F70', fontSize: 11 }, bookPrice: { color: '#A65D45', fontWeight: '800', fontSize: 11, marginTop: 3 }, smallAction: { padding: 7 }, editText: { color: '#76543F', fontWeight: '800' }, deleteText: { color: '#B34E55', fontWeight: '800' },
  filter: { paddingVertical: 8, paddingHorizontal: 11, borderRadius: 18, backgroundColor: '#EFE6DB', marginRight: 7 }, filterActive: { backgroundColor: '#76543F' }, filterText: { color: '#76543F', fontSize: 11, fontWeight: '700' }, filterTextActive: { color: '#FFFFFF' },
  orderCard: { backgroundColor: '#FFFCF7', borderWidth: 1, borderColor: '#E8DED1', borderRadius: 13, padding: 13, marginBottom: 12 }, orderTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }, orderCode: { color: '#493B30', fontWeight: '900' }, status: { color: '#A65D45', fontWeight: '800', fontSize: 12 }, detail: { color: '#594332', fontSize: 12, marginTop: 5 }, productLine: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, borderTopWidth: 1, borderTopColor: '#F0E8DF', paddingTop: 5, marginTop: 5 }, total: { color: '#A65D45', fontWeight: '900', textAlign: 'right', marginTop: 9 }, empty: { color: '#927F70', textAlign: 'center', padding: 30 },
});
