/* Фоновый поток для 3D-букв: подключает шрифт и движок рендера и считает картинки,
   пока страница остаётся отзывчивой. */
const q=self.location.search||'';
importScripts('font.js'+q,'render3d.js'+q);
