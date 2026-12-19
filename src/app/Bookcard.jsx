
import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';

export default function FlowerCard({ book, flower, onPress }) {
  // Hỗ trợ cả tên prop cũ và mới để tránh lỗi khi chuyển đổi
  const item = book || flower;

  if (!item) return null;

  const image = item.image || item.images?.[0];

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.8}
    >
      {image ? (
        <Image
          source={
            typeof image === 'string'
              ? { uri: image }
              : image
          }
          style={styles.image}
          resizeMode="cover"
        />
      ) : (
        <View style={[styles.image, styles.noImage]}>
          <Text>📚</Text>
        </View>
      )}

      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={2}>
          {item.name || item.title}
        </Text>

        <Text style={styles.author} numberOfLines={1}>
          Tác giả: {item.author || 'Đang cập nhật'}
        </Text>

        <Text style={styles.category}>
          {item.category || 'Sách'}
        </Text>

        <Text style={styles.price}>
          {Number(item.price || 0).toLocaleString('vi-VN')}đ
        </Text>

        {item.oldPrice > item.price && (
          <Text style={styles.oldPrice}>
            {Number(item.oldPrice).toLocaleString('vi-VN')}đ
          </Text>
        )}

        <View style={styles.bottom}>
          <Text style={styles.rating}>
            ⭐ {item.rating || '5.0'}
          </Text>

          <Text style={styles.sold}>
            Đã bán {item.sold || 0}
          </Text>
        </View>

        <Text style={styles.detail}>
          Xem chi tiết →
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
  },
  image: {
    width: '100%',
    height: 160,
    backgroundColor: '#F8F0EA',
  },
  noImage: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: {
    width: '100%',
    padding: 10,
  },
  name: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#704343',
    minHeight: 38,
  },
  author: {
    fontSize: 12,
    color: '#A98B83',
    marginTop: 5,
  },
  category: {
    fontSize: 12,
    color: '#A65D5D',
    marginTop: 4,
  },
  price: {
    fontSize: 16,
    color: '#C44545',
    fontWeight: 'bold',
    marginTop: 7,
  },
  oldPrice: {
    fontSize: 12,
    color: '#999999',
    textDecorationLine: 'line-through',
    marginTop: 2,
  },
  bottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  rating: {
    fontSize: 12,
    color: '#A65D5D',
  },
  sold: {
    fontSize: 11,
    color: '#999999',
  },
  detail: {
    color: '#A65D5D',
    textAlign: 'center',
    marginTop: 10,
    fontWeight: 'bold',
  },
});
