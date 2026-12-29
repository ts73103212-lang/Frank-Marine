import { ART } from './art.js';
export const face = (who, mood) => ART[`${who}_${mood}`] || ART[`${who}_normal`] || ART[`${who}_smile`] || ART.frank_smile;
const ROLE = { frank: ['フランク', '社長'], papa: ['父さん', '先代社長'], mirai: ['ミライ', s => (s?.flags?.sc_dock ? '大ドック長' : s?.chapter >= 3 ? '生産係' : '見習い')], daisuke: ['ダイスケ', '現場のムードメーカー'], gen: ['源さん', '棟梁'], kuro: ['クロ', s => ['検査員', '検査員', '検査員', '船級協会', '主任検査官', '首席検査官'][s?.chapter || 1]], daniele: ['ダニエレ', '兄 / ダニエレ・マリン社長'], todo: ['轟 組合長', '潮見漁協'], ino: ['猪又', '猪又鉄工所'], gin: ['銀次', '潮見信用金庫'], wata: ['渡瀬', '渡瀬汽船 社長'], taka: ['鷹取', '大洋商事'], kuma: ['白熊', '北極エナジー'], fuka: ['深見 博士', '海洋庁'] };
export const name = (w, s) => { const r = ROLE[w]; return r ? [r[0], typeof r[1] === 'function' ? r[1](s) : r[1]] : ['', '']; };
export const CLIENT = { boat: 'todo', shallow: 'todo', islander: 'wata', tug: 'ino', coaster: 'taka', ferry: 'wata', bulk: 'taka', survey: 'fuka', cape: 'taka', lng: 'kuma', sub: 'fuka' };
