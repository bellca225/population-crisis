// GitHub Pages는 /home을 열면 home.html을 찾습니다.
// 화면마다 같은 파일을 두어, 주소를 바로 열거나 새로고침해도 보이게 합니다.
import fs from 'node:fs';

for (const page of ['map', 'home', 'move', 'deck', 'particles', 'globe', '404']) {
  fs.copyFileSync('dist/index.html', `dist/${page}.html`);
}
