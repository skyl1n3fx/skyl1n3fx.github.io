// Nombres, personajes y gestos. Sin DOM.
export const CAST = [
  { name: 'Revisor', hat: 'gorra', a: '#d8412f', b: '#9e2a26' }, { name: 'Aviadora', hat: 'casco', a: '#f2a93b', b: '#c67a1f' }, { name: 'Detective', hat: 'fedora', a: '#2f8f8b', b: '#1c625f' },
  { name: 'Condesa', hat: 'cloche', a: '#f2efe2', b: '#c9bfa4' }, { name: 'Mago', hat: 'chistera', a: '#3d5fa8', b: '#28427c' }, { name: 'Cocinera', hat: 'toque', a: '#ef8f7c', b: '#c4604f' },
];
export const BOTS = ['Chispas', 'Don Riel', 'Traviesa', 'Farola', 'Carbonilla', 'Bisagra', 'Doña Vía', 'Remache', 'Tiquet', 'Humareda'];
export const EMOTES = ['ヽ(^o^)ノ', '(>_<)', '(¬_¬)', 'm(_ _)m'];
export const cleanName = s => (typeof s === 'string' ? s : '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14) || 'Pasajero';
