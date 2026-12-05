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

const categoryChildren: Partial<Record<string, LaoDongCategory[]>> = {
    'xa-hoi': [
        { slug: 'moi-truong', name: 'Môi trường', hasRss: true },
        { slug: 'giao-thong', name: 'Giao thông', hasRss: true },
    ],
    'thoi-su': [
        { slug: 'su-kien-binh-luan', name: 'Sự kiện bình luận', hasRss: true },
    ],
    'cong-doan': [
        { slug: 'cach-lam-hay-tu-co-so', name: 'Cách làm hay từ cơ sở', hasRss: false },
        { slug: 'vi-loi-ich-doan-vien', name: 'Vì lợi ích đoàn viên', hasRss: false },
    ],
    'kinh-doanh': [
        { slug: 'tien-te-dau-tu', name: 'Tiền tệ & Đầu tư', hasRss: true },
        { slug: 'thi-truong', name: 'Thị trường', hasRss: true },
        { slug: 'doanh-nghiep-doanh-nhan', name: 'Doanh nghiệp - Doanh nhân', hasRss: true },
    ],
    'the-gioi': [
        { slug: 'tu-lieu', name: 'Tư liệu', hasRss: true },
    ],
    'the-thao': [
        { slug: 'bong-da', name: 'Bóng đá Việt Nam', hasRss: true },
        { slug: 'bong-da-quoc-te', name: 'Bóng đá quốc tế', hasRss: true },
        { slug: 'bong-chuyen', name: 'Bóng chuyền', hasRss: true },
        { slug: 'lich-thi-dau', name: 'Lịch thi đấu', hasRss: true },
        { slug: 'golf', name: 'Golf', hasRss: true },
        { slug: 'tennis', name: 'Tennis', hasRss: true },
    ],
    'van-hoa-giai-tri': [
        { slug: 'van-hoa', name: 'Văn hóa', hasRss: true },
        { slug: 'giai-tri', name: 'Giải trí', hasRss: true },
        { slug: 'thoi-trang', name: 'Thời trang', hasRss: true },
        { slug: 'sach-hay', name: 'Sách hay', hasRss: true },
    ],
    'bat-dong-san': [
        { slug: 'nha-dep', name: 'Nhà đẹp', hasRss: true },
        { slug: 'quy-hoach', name: 'Quy hoạch', hasRss: true },
    ],
    'suc-khoe': [
        { slug: 'y-te', name: 'Y tế', hasRss: true },
        { slug: 'dinh-duong-am-thuc', name: 'Dinh dưỡng - Ẩm thực', hasRss: true },
        { slug: 'lam-dep', name: 'Làm đẹp', hasRss: true },
        { slug: 'cac-loai-benh', name: 'Các loại bệnh', hasRss: true },
    ],
    'phap-luat': [
        { slug: 'tu-van-phap-luat', name: 'Tư vấn pháp luật', hasRss: true },
        { slug: 'an-ninh-hinh-su', name: 'An ninh hình sự', hasRss: true },
    ],
    'giao-duc': [
        { slug: 'chinh-sach-giao-duc', name: 'Chính sách giáo dục', hasRss: true },
        { slug: 'tuyen-sinh', name: 'Tuyển sinh', hasRss: true },
    ],
    'ban-doc': [
        { slug: 'dieu-tra-theo-thu-ban-doc', name: 'Điều tra theo đơn thư', hasRss: true },
        { slug: 'giai-dap-phap-luat', name: 'Chính sách', hasRss: true },
        { slug: 'y-kien-ban-doc', name: 'Ý kiến - Hồi âm', hasRss: true },
    ],
    'xe': [
        { slug: 'xu-huong-xe', name: 'Thị trường xe', hasRss: true },
        { slug: 'lai-xe-an-toan', name: 'Lái xe an toàn', hasRss: false },
    ],
    'media': [
        { slug: 'video', name: 'Lao Động TV', hasRss: true },
        { slug: 'hypertext', name: 'Hypertext', hasRss: true },
        { slug: 'photo', name: 'Photo', hasRss: true },
        { slug: 'podcast', name: 'Podcast', hasRss: true },
    ],
    'cong-nghe': [
        { slug: 'the-gioi-so', name: 'Thế giới số', hasRss: true },
        { slug: 'vu-khi', name: 'Vũ khí - Quân sự', hasRss: true },
    ],
    'mat-tran': [
        { slug: 'hoat-dong-mat-tran', name: 'Hoạt động Mặt trận', hasRss: true },
        { slug: 'cong-doan', name: 'Công đoàn', hasRss: true },
        { slug: 'dttg', name: 'Dân tộc & Tôn giáo', hasRss: false },
        { slug: 'nguoi-viet-tu-te', name: 'Người Việt tử tế', hasRss: true },
        { slug: 'tam-long-vang', name: 'Tấm lòng vàng', hasRss: true },
    ],
    'gia-dinh-hon-nhan': [
        { slug: 'chuyen-nha-minh', name: 'Chuyện nhà mình', hasRss: false },
        { slug: 'yeu-360', name: 'Yêu 360', hasRss: false },
        { slug: 'nuoi-con', name: 'Nuôi con', hasRss: true },
    ],
    'viec-lam': [
        { slug: 'tu-van-lao-dong', name: 'Tư vấn lao động', hasRss: false },
        { slug: 'xuat-khau-lao-dong', name: 'Xuất khẩu lao động', hasRss: false },
    ],
    'tam-long-vang': [
        { slug: 'tlv-canh-doi', name: 'Cảnh đời', hasRss: false },
        { slug: 'tlv-tin-hoat-dong', name: 'Tin hoạt động', hasRss: true },
    ],
}

export const homeCategories = categories
    .filter(({ hasRss }) => hasRss)
    .map((category) => ({ ...category, children: categoryChildren[category.slug] ?? [] }))

const mainSlugs = new Set(categories.map(({ slug }) => slug))

export const allCategories = [
    ...categories,
    ...homeCategories.flatMap(({ children }) => children).filter(({ slug }) => !mainSlugs.has(slug)),
]
