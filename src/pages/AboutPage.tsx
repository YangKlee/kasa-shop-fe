import { Link } from 'react-router-dom';
import {
  Award,
  HeartHandshake,
  MapPin,
  Phone,
  Mail,
  Clock,
  UserCheck,
} from 'lucide-react';
import { KASA_TEAM_MEMBERS, TeamMemberCard } from '../components/TeamMemberCard';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6">
      {/* Intro Story */}
      <section className="kasa-card overflow-hidden bg-gradient-to-br from-[#FFFDF8] via-[#FFDDDD]/45 to-[#FFE8C4]/65 p-8 sm:p-12">
        <div className="grid items-center gap-8 md:grid-cols-2">
          <div>
            <span className="inline-block rounded-full bg-[#FFCED8] px-3.5 py-1 text-xs font-semibold">
              Câu chuyện thương hiệu
            </span>
            <h1 className="mt-4 font-serif text-3xl font-bold sm:text-4xl">
              Kasa Shop — Nghệ thuật chiếc ô đồng hành cùng mỗi bước chân
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-[#5C4750] sm:text-base">
              Lấy cảm hứng từ chữ <em>Kasa (傘)</em> trong văn hóa thủ công
              Nhật Bản, Kasa Shop ra đời với mong muốn nâng tầm chiếc ô che mưa
              nắng quen thuộc thành một phụ kiện tinh tế, bền bỉ và giàu cảm
              hứng.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#5C4750] sm:text-base">
              Từng sản phẩm tại Kasa Shop đều được tuyển chọn kỹ từ độ đàn hồi
              của nan sợi thủy tinh/carbon cho tới khả năng trượt nước và cản
              tia cực tím UPF 50+ của từng lớp vải tán.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <img
              src="/images/brand/hero-umbrella.svg"
              alt="Minh họa thương hiệu Kasa Shop"
              className="rounded-2xl border border-[#F0CFA0] bg-[#FFF4DE]"
            />
            <img
              src="/images/brand/brand-craft.svg"
              alt="Nghệ thuật thủ công Kasa Shop"
              className="mt-6 rounded-2xl border border-[#EFA8B8] bg-[#FFDDDD]"
            />
          </div>
        </div>
      </section>

      {/* Commitments */}
      <section>
        <h2 className="mb-6 font-serif text-2xl font-bold sm:text-3xl">
          Cam kết chất lượng từ Kasa Shop
        </h2>
        <div className="grid gap-5 md:grid-cols-3">
          <div className="kasa-card bg-[#FFE8C4]/55 p-6">
            <Award className="h-7 w-7 text-[#B84A69]" />
            <h3 className="mt-3 text-lg font-bold">Chất liệu chuẩn xác</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#5C4750]">
              Khung hợp kim nhôm, thép không gỉ hoặc sợi carbon/thủy tinh chịu
              gió tốt; vải Pongee 210T–280T và màng POE trong suốt an toàn.
            </p>
          </div>
          <div className="kasa-card bg-[#FFDDDD]/55 p-6">
            <HeartHandshake className="h-7 w-7 text-[#B84A69]" />
            <h3 className="mt-3 text-lg font-bold">Minh bạch thông số & kho</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#5C4750]">
              Mọi sản phẩm công khai rõ kích thước, trọng lượng, chất liệu và số
              lượng tồn kho thực tế giúp bạn lựa chọn chính xác ngay lần đầu.
            </p>
          </div>
          <div className="kasa-card bg-[#FFCED8]/45 p-6">
            <Clock className="h-7 w-7 text-[#B84A69]" />
            <h3 className="mt-3 text-lg font-bold">
              Giao hàng & Thanh toán linh hoạt
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#5C4750]">
              Hỗ trợ thanh toán COD khi nhận hàng hoặc chuyển khoản QR nhanh
              chóng. Miễn phí vận chuyển toàn quốc cho đơn từ 500.000 ₫.
            </p>
          </div>
        </div>
      </section>

      {/* Team Members */}
      <section>
        <h2 className="font-serif text-2xl font-bold sm:text-3xl">
          Danh sách thành viên
        </h2>
        <p className="mt-1.5 text-sm text-[#5C4750]">
          Đội ngũ cùng xây dựng và vận hành Kasa Shop.
        </p>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {KASA_TEAM_MEMBERS.map((member, idx) => (
            <TeamMemberCard
              key={member.fullName}
              fullName={member.fullName}
              index={idx}
              isOwner={member.isOwner}
            />
          ))}
        </div>
      </section>

      {/* Store Contact */}
      <section className="kasa-card bg-[#FFFDF8] p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <h2 className="font-serif text-2xl font-bold">
              Chủ trang web và liên hệ
            </h2>
            <div className="mt-4 space-y-2.5 text-sm text-[#5C4750]">
              <p className="flex items-center gap-2.5">
                <UserCheck className="h-4 w-4 text-[#B84A69]" />
                <span>
                  Người sở hữu:{' '}
                  <strong className="font-semibold text-[#2D1E24]">
                    Phan Ngọc Mai
                  </strong>
                </span>
              </p>
              <p className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-[#B84A69]" />
                <span>Địa chỉ: Quy Nhơn Nam, Gia Lai</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-[#B84A69]" />
                <span>Hotline tư vấn: 0912 345 678</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-[#B84A69]" />
                <span>Email: support@kasashop.vn</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-[#B84A69]" />
                <span>
                  Giờ mở cửa: 08:30 – 21:00 tất cả các ngày trong tuần
                </span>
              </p>
            </div>
          </div>

          <Link
            to="/products"
            className="kasa-btn-primary inline-flex shrink-0 items-center justify-center rounded-full px-6 py-3 text-sm"
          >
            Xem toàn bộ sản phẩm →
          </Link>
        </div>
      </section>
    </div>
  );
}
