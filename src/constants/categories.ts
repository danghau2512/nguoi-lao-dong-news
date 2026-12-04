import type { NewsCategory } from '../types/news'

type LaoDongCategory = NewsCategory & { hasRss: boolean }

export const categories: LaoDongCategory[] = [
    { slug: 'xa-hoi', name: 'Xã hội', hasRss: true },
    { slug: 'thoi-su', name: 'Thời sự', hasRss: true },
    { slug: 'cong-doan', name: 'Công đoàn', hasRss: true },
    { slug: 'kinh-doanh', name: 'Kinh doanh', hasRss: true },
    { slug: 'the-gioi', name: 'Thế giới', hasRss: true },
    { slug: 'the-thao', name: 'Thể thao', hasRss: true },
    { slug: 'van-hoa-giai-tri', name: 'Văn hóa - Giải trí', hasRss: true },
    { slug: 'bat-dong-san', name: 'Bất động sản', hasRss: true },
    { slug: 'suc-khoe', name: 'Sức khỏe', hasRss: true },
    { slug: 'phap-luat', name: 'Pháp luật', hasRss: true },
    { slug: 'giao-duc', name: 'Giáo dục', hasRss: true },
    { slug: 'ban-doc', name: 'Bạn đọc', hasRss: true },
    { slug: 'xe', name: 'Xe', hasRss: true },
    { slug: 'media', name: 'Media', hasRss: true },
    { slug: 'cong-nghe', name: 'Công nghệ', hasRss: true },
    { slug: 'du-lich', name: 'Du lịch', hasRss: false },
    { slug: 'mat-tran', name: 'Mặt trận', hasRss: true },
    { slug: 'gia-dinh-hon-nhan', name: 'Hôn nhân gia đình', hasRss: true },
    { slug: 'viec-lam', name: 'Tin tức việc làm', hasRss: true },
    { slug: 'dinh-chinh', name: 'Đính chính', hasRss: true },
    { slug: 'tam-long-vang', name: 'Tấm lòng vàng', hasRss: true },
    { slug: 'cong-doan-toan-quoc', name: 'Công đoàn Việt Nam', hasRss: true },
    { slug: 'dttg', name: 'Dân tộc & Tôn giáo', hasRss: false },
    { slug: 'ldt', name: 'Lao Động Trẻ', hasRss: false },
]