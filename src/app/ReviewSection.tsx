
import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, Image, ScrollView,
  ActivityIndicator, Alert, StyleSheet,
} from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';

type Review = {
  _id: string; productId: string; userId: string; userName: string;
  rating: number; comment: string; images: string[]; createdAt: string; updatedAt: string;
};

type Props = { productId: string; token: string; baseUrl: string };

export default function ReviewSection({ productId, token, baseUrl }: Props) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [average, setAverage] = useState(0);
  const [counts, setCounts] = useState<Record<number, number>>({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });
  const [filter, setFilter] = useState(0);
  const [photoOnly, setPhotoOnly] = useState(false);
  const [canReview, setCanReview] = useState(false);
  const [mine, setMine] = useState<Review | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const request = async (url: string, options: any = {}) => {
    const headers: any = { ...(options.headers || {}) };
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(url, { ...options, headers });
    const raw = await response.text();

    let data: any = {};
    try {
      data = raw ? JSON.parse(raw) : {};
    } catch {
      throw new Error('Server trả dữ liệu không hợp lệ.');
    }

    if (!response.ok) throw new Error(data.error || 'Yêu cầu không thành công.');
    return data;
  };

  const load = async () => {
    setLoading(true);
    try {
      const data = await request(`${baseUrl}/reviews/${encodeURIComponent(productId)}`);
      setReviews(Array.isArray(data.reviews) ? data.reviews : []);
      setAverage(Number(data.average || 0));
      setCounts(data.counts || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });

      if (token) {
        const mineData = await request(`${baseUrl}/reviews/${encodeURIComponent(productId)}/mine`);
        setCanReview(!!mineData.canReview);
        setMine(mineData.review || null);
      } else {
        setCanReview(false);
        setMine(null);
      }
    } catch (error: any) {
      Alert.alert('Lỗi đánh giá', error.message || 'Không tải được đánh giá.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [productId, token]);

  const startEdit = (review?: Review | null) => {
    setEditing(!!review);
    setRating(review?.rating || 5);
    setComment(review?.comment || '');
    setPhotos(review?.images || []);
  };

  const choosePhotos = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        return Alert.alert('Thiếu quyền', 'Hãy cho phép truy cập thư viện ảnh.');
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: 5,
        quality: 0.55,
      });

      if (!result.canceled && result.assets?.length) {
        setPhotos(prev => [...prev, ...result.assets.map(item => item.uri)].slice(0, 5));
      }
    } catch {
      Alert.alert('Lỗi', 'Không thể mở thư viện ảnh.');
    }
  };

  const save = async () => {
    if (!token) return Alert.alert('Cần đăng nhập', 'Vui lòng đăng nhập để đánh giá.');

    if (!canReview) {
      return Alert.alert('Chưa thể đánh giá', 'Bạn chỉ được đánh giá sau khi đơn hàng đã giao thành công.');
    }

    if (!comment.trim() && photos.length === 0) {
      return Alert.alert('Thiếu nội dung', 'Nhập nhận xét hoặc thêm ít nhất một ảnh.');
    }

    try {
      setSaving(true);
      const imageUrls: string[] = [];

      for (const uri of photos) {
        if (/^https?:\/\//i.test(uri)) {
          imageUrls.push(uri);
          continue;
        }

        const base64 = await FileSystem.readAsStringAsync(uri, { encoding: 'base64' });

        const uploaded = await request(`${baseUrl}/reviews/upload-image`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            image: base64,
            fileName: `review_${Date.now()}.jpg`,
          }),
        });

        imageUrls.push(uploaded.imageUrl);
      }

      const payload = { rating, comment: comment.trim(), images: imageUrls };

      const url = editing && mine
        ? `${baseUrl}/reviews/${encodeURIComponent(mine._id)}`
        : `${baseUrl}/reviews/${encodeURIComponent(productId)}`;

      await request(url, {
        method: editing && mine ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      setEditing(false);
      setComment('');
      setPhotos([]);
      setRating(5);

      await load();
      Alert.alert('Thành công', 'Đánh giá đã được lưu.');
    } catch (error: any) {
      Alert.alert('Không thể lưu đánh giá', error.message || 'Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!mine) return;

    Alert.alert('Xóa đánh giá', 'Bạn có chắc muốn xóa đánh giá của mình?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          try {
            await request(`${baseUrl}/reviews/${encodeURIComponent(mine._id)}`, {
              method: 'DELETE',
            });

            await load();
            startEdit(null);
            Alert.alert('Thành công', 'Đã xóa đánh giá.');
          } catch (error: any) {
            Alert.alert('Lỗi', error.message || 'Không thể xóa đánh giá.');
          }
        },
      },
    ]);
  };

  const visible = reviews.filter(item =>
    (filter === 0 || item.rating === filter) &&
    (!photoOnly || (item.images || []).length > 0)
  );

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>ĐÁNH GIÁ SẢN PHẨM</Text>

      <View style={styles.summary}>
        <Text style={styles.average}>
          {average.toFixed(1)}
          <Text style={styles.outOf}>/5</Text>
        </Text>

        <View style={{ flex: 1 }}>
          <Text style={styles.stars}>★★★★★</Text>
          <Text style={styles.muted}>{reviews.length} đánh giá</Text>
        </View>
      </View>

      {[5, 4, 3, 2, 1].map(star => {
        const count = counts[star] || 0;
        const percent = reviews.length ? count / reviews.length * 100 : 0;

        return (
          <View key={star} style={styles.ratingLine}>
            <Text style={styles.ratingLabel}>{star} sao</Text>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${percent}%` }]} />
            </View>
            <Text style={styles.ratingCount}>{count}</Text>
          </View>
        );
      })}

      <View style={styles.filters}>
        {[0, 5, 4, 3, 2, 1].map(star => (
          <TouchableOpacity
            key={star}
            style={[styles.filter, filter === star && styles.active]}
            onPress={() => setFilter(star)}
          >
            <Text style={[styles.filterText, filter === star && styles.activeText]}>
              {star ? `${star} sao` : 'Tất cả'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={[styles.filter, photoOnly && styles.active, { alignSelf: 'flex-start', marginTop: 8 }]}
        onPress={() => setPhotoOnly(value => !value)}
      >
        <Text style={[styles.filterText, photoOnly && styles.activeText]}>
          {photoOnly ? '☑ ' : '□ '}Có hình ảnh
        </Text>
      </TouchableOpacity>

      {token && canReview && (
        <View style={styles.form}>
          <Text style={styles.formTitle}>
            {mine ? 'ĐÁNH GIÁ CỦA BẠN' : 'VIẾT ĐÁNH GIÁ'}
          </Text>

          <View style={styles.starPicker}>
            {[1, 2, 3, 4, 5].map(star => (
              <TouchableOpacity key={star} onPress={() => setRating(star)}>
                <Text style={[styles.starButton, star <= rating && styles.starSelected]}>
                  ★
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TextInput
            style={styles.input}
            placeholder="Chia sẻ cảm nhận của bạn..."
            placeholderTextColor="#A18B78"
            value={comment}
            onChangeText={setComment}
            multiline
          />

          <View style={styles.photoRow}>
            {photos.map((uri, index) => (
              <View key={`${uri}_${index}`} style={styles.photoWrap}>
                <Image source={{ uri }} style={styles.thumb} />

                <TouchableOpacity
                  style={styles.removePhoto}
                  onPress={() => setPhotos(prev => prev.filter((_, i) => i !== index))}
                >
                  <Text style={{ color: '#FFF', fontWeight: 'bold' }}>×</Text>
                </TouchableOpacity>
              </View>
            ))}

            {photos.length < 5 && (
              <TouchableOpacity style={styles.addPhoto} onPress={choosePhotos}>
                <Text style={{ fontSize: 24, color: '#8B684E' }}>＋</Text>
                <Text style={styles.muted}>Thêm ảnh</Text>
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={styles.submit}
            disabled={saving}
            onPress={save}
          >
            {saving
              ? <ActivityIndicator color="#FFF" />
              : <Text style={styles.submitText}>
                  {editing ? 'CẬP NHẬT ĐÁNH GIÁ' : 'GỬI ĐÁNH GIÁ'}
                </Text>
            }
          </TouchableOpacity>

          {mine && (
            <TouchableOpacity onPress={remove} style={{ marginTop: 12 }}>
              <Text style={styles.deleteText}>XÓA ĐÁNH GIÁ CỦA TÔI</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {!token && (
        <Text style={styles.notice}>
          Đăng nhập và mua sản phẩm để đánh giá sau khi đơn hàng đã giao.
        </Text>
      )}

      {token && !canReview && (
        <Text style={styles.notice}>
          Bạn cần có đơn hàng đã giao thành công chứa sản phẩm này mới được đánh giá.
        </Text>
      )}

      {mine && !editing && canReview && (
        <TouchableOpacity style={styles.editLink} onPress={() => startEdit(mine)}>
          <Text style={styles.linkText}>CHỈNH SỬA ĐÁNH GIÁ CỦA BẠN</Text>
        </TouchableOpacity>
      )}

      {loading ? (
        <ActivityIndicator color="#8B684E" style={{ marginTop: 15 }} />
      ) : visible.length === 0 ? (
        <Text style={styles.notice}>Chưa có đánh giá phù hợp.</Text>
      ) : (
        visible.map(item => (
          <View key={item._id} style={styles.reviewCard}>
            <Text style={styles.user}>{item.userName || 'Khách hàng'}</Text>

            <Text style={styles.stars}>
              {'★'.repeat(item.rating)}
              {'☆'.repeat(5 - item.rating)}
            </Text>

            <Text style={styles.date}>
              {new Date(item.updatedAt || item.createdAt).toLocaleDateString('vi-VN')}
            </Text>

            {!!item.comment && (
              <Text style={styles.comment}>{item.comment}</Text>
            )}

            {!!item.images?.length && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginTop: 9 }}
              >
                {item.images.map((uri, index) => (
                  <Image
                    key={`${item._id}_${index}`}
                    source={{ uri }}
                    style={styles.reviewImage}
                  />
                ))}
              </ScrollView>
            )}

            {mine?._id === item._id && (
              <TouchableOpacity style={styles.editLink} onPress={() => startEdit(item)}>
                <Text style={styles.linkText}>SỬA ĐÁNH GIÁ NÀY</Text>
              </TouchableOpacity>
            )}
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 28,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#E8DED1',
    marginBottom: 35,
  },

  heading: {
    color: '#594332',
    fontSize: 19,
    fontWeight: 'bold',
    marginBottom: 14,
    letterSpacing: 0.5,
  },

  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1E9DE',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
  },

  average: {
    color: '#8B684E',
    fontSize: 36,
    fontWeight: 'bold',
    marginRight: 16,
  },

  outOf: {
    fontSize: 15,
    color: '#A18B78',
  },

  stars: {
    color: '#D49A43',
    fontSize: 17,
    letterSpacing: 1,
  },

  muted: {
    color: '#A18B78',
    fontSize: 12,
    marginTop: 3,
  },

  ratingLine: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
  },

  ratingLabel: {
    width: 48,
    color: '#80664F',
    fontSize: 12,
  },

  track: {
    flex: 1,
    height: 8,
    backgroundColor: '#EDE3D5',
    borderRadius: 5,
    overflow: 'hidden',
  },

  fill: {
    height: 8,
    backgroundColor: '#C69A6B',
    borderRadius: 5,
  },

  ratingCount: {
    width: 28,
    textAlign: 'right',
    color: '#A18B78',
    fontSize: 12,
  },

  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 14,
    gap: 7,
  },

  filter: {
    borderWidth: 1,
    borderColor: '#DCCBB8',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 13,
    backgroundColor: '#FFFDF9',
  },

  active: {
    backgroundColor: '#8B684E',
    borderColor: '#8B684E',
  },

  filterText: {
    color: '#80664F',
    fontSize: 12,
  },

  activeText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  form: {
    backgroundColor: '#F8F4ED',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E8DED1',
    padding: 15,
    marginTop: 18,
  },

  formTitle: {
    color: '#594332',
    fontWeight: 'bold',
    marginBottom: 7,
    fontSize: 14,
  },

  starPicker: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  starButton: {
    fontSize: 32,
    color: '#D9D0C5',
    marginRight: 7,
  },

  starSelected: {
    color: '#D49A43',
  },

  input: {
    minHeight: 90,
    borderWidth: 1,
    borderColor: '#DCCBB8',
    borderRadius: 12,
    padding: 12,
    textAlignVertical: 'top',
    marginTop: 10,
    color: '#493B30',
    backgroundColor: '#FFFDF9',
  },

  photoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
  },

  photoWrap: {
    position: 'relative',
    marginRight: 9,
    marginBottom: 9,
  },

  thumb: {
    width: 72,
    height: 72,
    borderRadius: 12,
  },

  removePhoto: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#8B684E',
    alignItems: 'center',
    justifyContent: 'center',
  },

  addPhoto: {
    width: 72,
    height: 72,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#C6AD92',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1E9DE',
  },

  submit: {
    backgroundColor: '#8B684E',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 15,
  },

  submitText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    letterSpacing: 0.4,
  },

  deleteText: {
    color: '#A34E3F',
    fontWeight: 'bold',
  },

  notice: {
    color: '#80664F',
    fontSize: 13,
    marginTop: 14,
    lineHeight: 20,
  },

  editLink: {
    alignSelf: 'flex-start',
    marginTop: 12,
    paddingVertical: 5,
  },

  linkText: {
    color: '#8B684E',
    fontWeight: 'bold',
  },

  reviewCard: {
    backgroundColor: '#FFFDF9',
    borderWidth: 1,
    borderColor: '#E8DED1',
    borderRadius: 15,
    padding: 14,
    marginTop: 11,
  },

  user: {
    color: '#594332',
    fontWeight: 'bold',
    fontSize: 14,
  },

  date: {
    color: '#A18B78',
    fontSize: 11,
    marginTop: 3,
  },

  comment: {
    color: '#594D41',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 9,
  },

  reviewImage: {
    width: 105,
    height: 105,
    borderRadius: 11,
    marginRight: 9,
  },
});
