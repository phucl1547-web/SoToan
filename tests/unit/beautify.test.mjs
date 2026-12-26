import assert from 'node:assert/strict';
import {beautify,handwritten} from '../../src/beautify.js';

const DU = {amount: 0.7, baseline: true, slant: true, size: true, spacing: true, smooth: true};
const TAT = {baseline: false, slant: false, size: false, spacing: false, smooth: false};

// Trục y hướng xuống; (x, y) là mép trái của chữ trên đường chân. p phụ thuộc x để lộ ra nếu nét bị đổi chỗ.
const be = (i, x) => 0.6 + 0.3 * Math.sin(i * 1.7 + x);
const tron = (x, y, h = 20) => Array.from({length: 17}, (_, i) => {
  const g = i * Math.PI / 8;
  return [x + 7 + 7 * Math.cos(g), y - h / 2 + h / 2 * Math.sin(g), be(i, x)];
});
const so = (x, y, h = 34) => Array.from({length: 9}, (_, i) =>
  [x + 8 - i * 0.8 + 0.4 * Math.sin(i * 2), y - h + h * i / 8, be(i, x)]);
const dong = (x, y, doc) => [0, 23, 41, 66, 85, 110].map((dx, i) =>
  i % 3 === 1 ? so(x + dx, y + doc * i) : tron(x + dx, y + doc * i, 18 + (i % 3) * 2));

const khung = diem => {
  const xs = diem.map(d => d[0]), ys = diem.map(d => d[1]);
  const x1 = Math.min(...xs), x2 = Math.max(...xs), y1 = Math.min(...ys), y2 = Math.max(...ys);
  return {x1, x2, y1, y2, cx: (x1 + x2) / 2, cy: (y1 + y2) / 2};
};
const lechChan = nets => { const c = nets.map(n => khung(n).y2); return Math.max(...c) - Math.min(...c); };
const cungDang = (vao, ra) => {
  assert.equal(ra.length, vao.length, 'số nét phải giữ nguyên');
  ra.forEach((net, i) => {
    assert.deepEqual(net.map(d => d[2]), vao[i].map(d => d[2]), `nét ${i}: p hoặc thứ tự nét bị đổi`);
    assert.ok(net.every(d => d.length === 3 && d.every(Number.isFinite)), `nét ${i}: có điểm hỏng`);
  });
};
const ganBang = (a, b, saiSo, loi) => {
  cungDang(a, b);
  a.forEach((net, i) => net.forEach((d, j) => [0, 1].forEach(k =>
    assert.ok(Math.abs(d[k] - b[i][j][k]) <= saiSo, `${loi} (nét ${i}, điểm ${j}: ${d[k]} và ${b[i][j][k]})`))));
};
const chay = (vao, options = DU) => {
  const goc = structuredClone(vao), ra = beautify(vao, options);
  assert.deepEqual(vao, goc, 'đầu vào không được thay đổi');
  cungDang(vao, ra);
  return ra;
};
const kiem = (ten, viec) => { viec(); console.log(`✓ ${ten}`); };

kiem('giữ nét, giữ p, không sửa đầu vào', () => {
  for (const amount of [0.3, 0.7, 1]) chay(dong(40, 100, 2), {...DU, amount});
  assert.deepEqual(beautify([], DU), []);
});

kiem('mức 0 hoặc tắt hết thì chữ đứng yên', () => {
  const vao = dong(40, 100, 2);
  ganBang(vao, chay(vao, {...DU, amount: 0}), 1e-9, 'mức 0 vẫn làm lệch chữ');
  ganBang(vao, chay(vao, {...TAT, amount: 1}), 1e-9, 'tắt hết vẫn làm lệch chữ');
});

kiem('điểm trùng không sinh NaN', () => {
  const cham = Array.from({length: 4}, () => [170, 95, 0.5]);
  const lap = tron(200, 100).flatMap(d => [d, [...d], [...d]]);
  const ra = chay([...dong(40, 100, 1), cham, lap, structuredClone(lap)]);
  const k = khung(ra[6]);
  assert.ok(k.x2 - k.x1 < 1e-6 && k.y2 - k.y1 < 1e-6, 'chấm bị kéo thành nét');
  chay([cham]);
});

kiem('tịnh tiến trước hay sau đều như nhau', () => {
  const doi = nets => nets.map(n => n.map(([x, y, p]) => [x + 1000, y - 400, p]));
  const vao = dong(40, 100, 2);
  ganBang(doi(chay(vao)), chay(doi(vao)), 1e-6, 'kết quả phụ thuộc vị trí trên trang');
});

kiem('dấu tiếng Việt đi cùng chữ', () => {
  // Dấu viết sau cùng, như khi viết xong cả tiếng rồi mới bỏ dấu.
  const vao = [tron(40, 100), tron(63, 103, 22), tron(90, 98, 18), tron(112, 101),
    [[65, 77, 0.5], [70, 71, 0.7], [75, 77, 0.4]], [[73, 68, 0.6], [78, 61, 0.3]], [[97, 104, 0.8]]];
  const truoc = vao.map(khung), sau = chay(vao).map(khung);
  for (const [dau, chu] of [[4, 1], [5, 1], [6, 2]]) for (const t of ['cx', 'cy']) {
    const lech = (sau[dau][t] - sau[chu][t]) - (truoc[dau][t] - truoc[chu][t]);
    assert.ok(Math.abs(lech) < 10, `dấu ${dau} rời chữ ${chu} theo ${t}: ${lech}`);
  }
  assert.ok(sau[4].y2 < sau[1].y1 && sau[5].cy < sau[4].cy, 'mũ và sắc phải nằm trên chữ, sắc trên mũ');
  assert.ok(sau[6].y1 > sau[2].y2, 'dấu nặng phải nằm dưới chữ');
});

kiem('hai dòng được nắn riêng, không nhập vào nhau', () => {
  const vao = [...dong(40, 100, 2), ...dong(55, 190, -2)], ra = chay(vao);
  const thang = chay(vao, {...TAT, baseline: true, amount: 1});
  for (const [a, b] of [[0, 6], [6, 12]]) {
    const truoc = khung(vao.slice(a, b).flat()), sau = khung(ra.slice(a, b).flat());
    assert.ok(Math.abs(sau.cy - truoc.cy) < 15 && Math.abs(sau.x1 - truoc.x1) < 20, 'dòng bị dời khỏi chỗ cũ');
    assert.ok(lechChan(thang.slice(a, b)) < lechChan(vao.slice(a, b)), 'chân chữ phải thẳng hơn');
  }
  assert.ok(khung(ra.slice(0, 6).flat()).y2 < khung(ra.slice(6).flat()).y1, 'hai dòng chồng lên nhau');
});

kiem('một nét vẫn ở gần chỗ cũ và không co rúm', () => {
  for (const net of [so(40, 100), tron(40, 100), [[40, 100, 0.5], [60, 101, 0.6], [80, 100, 0.4]], [[40, 100, 0.5]]]) {
    const a = khung(net), b = khung(chay([net])[0]), co = k => Math.max(k.x2 - k.x1, k.y2 - k.y1);
    assert.ok(Math.hypot(b.cx - a.cx, b.cy - a.cy) <= co(a) / 2 + 1, 'nét đơn bị dời quá xa');
    assert.ok(co(b) >= co(a) / 2 - 1e-9 && co(b) <= co(a) * 2 + 1e-9, 'nét đơn đổi cỡ quá nhiều');
  }
});

kiem('từng tùy chọn sửa đúng đặc điểm của dòng', () => {
  const strokes = [0, 16, 40, 58].map((x,i) => so(x, 50, [20,23,19,21][i]));
  const apply = (key, input=strokes) => chay(input, {...TAT, [key]:true, amount:1});
  const spread = ns => Math.max(...ns)-Math.min(...ns);
  const sizes = input => input.map(s => khung(s).y2-khung(s).y1);
  const gaps = input => input.slice(1).map((s,i) => khung(s).x1-khung(input[i]).x2);
  const slant = s => Math.abs(s[0][0]-s.at(-1)[0]);
  assert(spread(sizes(apply('size')))<spread(sizes(strokes)));
  assert(spread(gaps(apply('spacing')))<spread(gaps(strokes)));
  assert(slant(apply('slant')[0])<slant(strokes[0]));
  const noisy = Array.from({length:41},(_,i)=>[i%2?1:-1,i,1]);
  const filtered = apply('smooth',[noisy])[0];
  assert.deepEqual(filtered[0],noisy[0]);
  assert.deepEqual(filtered.at(-1),noisy.at(-1));
  assert(filtered.reduce((n,[x])=>n+Math.abs(x),0)<noisy.length*.8);
  const bar = [[0,80,1],[100,80,1]];
  assert.deepEqual(chay([...strokes,bar]).at(-1),bar);
  for(const flag of ['line','marker','tip','dash'])assert(!handwritten({kind:'stroke',[flag]:true}));
  assert(!handwritten({kind:'formula'}));
});

globalThis.DOMMatrix??=class{};
globalThis.indexedDB??={open:()=>({})};
const {turn,transform}=await import('../../src/render.js');
const {rub}=await import('../../src/eraser.js');
const {checked}=await import('../../src/files.js');
const {pack,unpack}=await import('../../src/pack.js');
kiem('nét gốc đi cùng phép biến đổi, bản sao và tệp sổ', () => {
  const pts=[[0,0,1],[50,0,1],[100,0,1]],src={pts:[[0,3,2.6],[50,-4,1],[100,3,1]],size:3};
  const sample={kind:'stroke',pts,inkSource:src,color:'#123456',size:4};
  for(const s of [sample,pack(sample)]){
    const moved=structuredClone(s);
    transform(moved,s,10,30,2,0,0,1.5);
    assert.deepEqual(moved.inkSource.pts,[[10,36,2.6],[110,22,1],[210,36,1]]);
    assert.equal(moved.inkSource.size,4.5);
    const rotated=structuredClone(s);
    turn(rotated,s,Math.PI/2,0,0);
    assert(Math.abs(rotated.inkSource.pts[1][0]-4)<1e-6);
    assert.equal(rotated.inkSource.pts[1][1],50);
    const cut=rub(s,[50,0],[50,0],8);
    assert.equal(cut.left.length,2);
    assert(cut.left.every(o=>!o.inkSource));
    assert.deepEqual(checked(JSON.parse(JSON.stringify(unpack(s))),true).inkSource,src);
  }
  assert.deepEqual(src.pts[0],[0,3,2.6]);
  for(const bad of [null,{}, {...src,size:-1}, {...src,pts:[]}, {...src,pts:[pts[0],pts[1],[NaN,0,1]]}])
    assert(!checked({...sample,inkSource:bad},true).inkSource);
});
