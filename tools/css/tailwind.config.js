// 화면 디자인(Tailwind 3.4.17) 설정 — css/site.css 를 만든다. 사용법은 README "화면 디자인(CSS)".
// content: 이 파일들에 적힌 클래스 이름만 CSS 로 만든다 (데이터의 문법 설명 HTML·카드 색도 포함).
// 예전에는 index.html 에서 인터넷(cdn.tailwindcss.com)으로 받아 브라우저가 즉석에서 만들었다. 아래 theme 은 그때 설정 그대로.

// 단원·특강 카드 색(data 의 accent). js/portal.js 가 `bg-${accent}-600` 처럼 이름을 조합하므로
// 파일에 그대로 적혀 있지 않아 따로 적어 둔다. 새 색을 쓰려면 여기에 추가 (validate.py 가 확인).
const ACCENTS = ['amber', 'cyan', 'emerald', 'fuchsia', 'indigo', 'lime', 'orange', 'pink', 'rose', 'sky', 'teal', 'violet'];
const accentClasses = ACCENTS.flatMap(c => [
  `bg-${c}-50`, `bg-${c}-50/50`, `bg-${c}-50/60`, `bg-${c}-600`, `hover:bg-${c}-700`,
  `border-${c}-100`, `border-${c}-200`, `hover:border-${c}-500`,
  `text-${c}-700`, `text-${c}-800`, `text-${c}-900`, `group-hover:text-${c}-600`,
]);

module.exports = {
  content: {
    relative: true,
    files: ['../../index.html', '../../js/**/*.js', '../../data/**/*.js'],
  },
  safelist: accentClasses,
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'Noto Sans JP', 'system-ui', 'sans-serif'],
        jp: ['Noto Sans JP', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#eef2ff',
          100: '#e0e7ff',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
        }
      }
    }
  },
};
