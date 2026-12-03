import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AboutPage } from '../../pages/AboutPage';
import {
  getVietnameseInitials,
  KASA_TEAM_MEMBERS,
  TeamMemberCard,
} from '../TeamMemberCard';

describe('TeamMemberCard & KASA_TEAM_MEMBERS', () => {
  describe('getVietnameseInitials', () => {
    it('extracts initials accurately from Vietnamese full names', () => {
      expect(getVietnameseInitials('Văn Thị Kim Anh')).toBe('VA');
      expect(getVietnameseInitials('Đường Yến Nhi')).toBe('ĐN');
      expect(getVietnameseInitials('Trần Thị Mỹ Ý')).toBe('TÝ');
      expect(getVietnameseInitials('Phan Ngọc Mai')).toBe('PM');
      expect(getVietnameseInitials('  Nguyễn   Khánh   Tân  ')).toBe('NT');
    });

    it('handles single-word and empty names gracefully', () => {
      expect(getVietnameseInitials('Kasa')).toBe('K');
      expect(getVietnameseInitials('')).toBe('KS');
      expect(getVietnameseInitials('   ')).toBe('KS');
    });
  });

  describe('KASA_TEAM_MEMBERS', () => {
    it('contains all 10 members in exact order with Phan Ngọc Mai as owner', () => {
      expect(KASA_TEAM_MEMBERS.map((m) => m.fullName)).toEqual([
        'Văn Thị Kim Anh',
        'Nguyễn Thảo Hà',
        'Nguyễn Thị Hoàng',
        'Phạm Thị Cẩm Hồng',
        'Nguyễn Thiên Lý',
        'Phan Ngọc Mai',
        'Đường Yến Nhi',
        'Nguyễn Khánh Tân',
        'Phạm Ngọc Anh Thư',
        'Trần Thị Mỹ Ý',
      ]);

      const owners = KASA_TEAM_MEMBERS.filter((m) => m.isOwner);
      expect(owners).toEqual([{ fullName: 'Phan Ngọc Mai', isOwner: true }]);
    });
  });

  describe('TeamMemberCard rendering', () => {
    it('renders owner card with "Chủ trang web" badge', () => {
      const html = renderToStaticMarkup(
        <TeamMemberCard fullName="Phan Ngọc Mai" index={5} isOwner />,
      );
      expect(html).toContain('Phan Ngọc Mai');
      expect(html).toContain('PM');
      expect(html).toContain('Chủ trang web');
      expect(html).not.toContain('Thành viên Kasa Shop');
    });

    it('renders regular member card with "Thành viên Kasa Shop" label', () => {
      const html = renderToStaticMarkup(
        <TeamMemberCard fullName="Đường Yến Nhi" index={6} />,
      );
      expect(html).toContain('Đường Yến Nhi');
      expect(html).toContain('ĐN');
      expect(html).toContain('Thành viên Kasa Shop');
      expect(html).not.toContain('Chủ trang web');
    });
  });

  describe('AboutPage rendering', () => {
    it('renders all 10 team members, owner info, and Quy Nhơn Nam address', () => {
      const html = renderToStaticMarkup(
        <MemoryRouter>
          <AboutPage />
        </MemoryRouter>,
      );

      expect(html).toContain('Danh sách thành viên');
      for (const member of KASA_TEAM_MEMBERS) {
        expect(html).toContain(member.fullName);
      }

      expect(html).toContain('Chủ trang web và liên hệ');
      expect(html).toContain('Người sở hữu:');
      expect(html).toContain('Phan Ngọc Mai');
      expect(html).toContain('Địa chỉ: Quy Nhơn Nam, Gia Lai');
      expect(html).toContain('Hotline tư vấn: 0912 345 678');
      expect(html).toContain('Email: support@kasashop.vn');
      expect(html).not.toContain('128 Nguyễn Trãi');
      expect(html).not.toContain('Hà Nội');
    });
  });
});
