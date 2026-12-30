import deathBird from '../assets/music/covers/death-bird.webp';
import wildling from '../assets/music/covers/wildling.webp';
import sparrow from '../assets/music/covers/sparrow.webp';
import omnipotent from '../assets/music/covers/omnipotent.webp';
import absurdBallad from '../assets/music/covers/absurd-ballad.webp';
import southRing from '../assets/music/covers/south-ring.webp';
import anheBridge from '../assets/music/covers/anhe-bridge.webp';
import borges from '../assets/music/covers/borges.webp';
import timeMachine from '../assets/music/covers/time-machine.webp';
import akuma from '../assets/music/covers/akuma.webp';
import reason from '../assets/music/covers/reason.webp';
import myWar from '../assets/music/covers/my-war.webp';
import winterFlower from '../assets/music/covers/winter-flower.webp';
import carmen from '../assets/music/covers/carmen.webp';
import cynic from '../assets/music/covers/cynic.webp';
import atrium from '../assets/music/covers/atrium.webp';
import servile from '../assets/music/covers/servile.webp';
import hotelCalifornia from '../assets/music/covers/hotel-california.webp';
import gatsby from '../assets/music/covers/gatsby.webp';
import badlands from '../assets/music/covers/badlands.webp';
import twilight from '../assets/music/covers/twilight.webp';
import addison from '../assets/music/covers/addison.webp';
import pureness from '../assets/music/covers/pureness.webp';
import echoes from '../assets/music/covers/echoes.webp';
import littleDream from '../assets/music/covers/little-dream.webp';
import nebo from '../assets/music/covers/nebo.webp';
import oldReleases from '../assets/music/covers/old-releases.webp';
import etazhi from '../assets/music/covers/etazhi.webp';
import ma from '../assets/music/covers/doudou-ma.webp';
import tongTong from '../assets/music/covers/doudou-tong-tong.webp';
import hamilton from '../assets/music/covers/hamilton.webp';
import oneLastKiss from '../assets/music/covers/one-last-kiss.webp';
import merryChristmas from '../assets/music/covers/merry-christmas-mr-lawrence.webp';

export interface Track {
  title: string;
  artist: string;
  cover: string;
  url: string;
}

const apple = (id: number, region = 'us') => `https://music.apple.com/${region}/song/${id}`;
const bilibili = (id: string) => `https://www.bilibili.com/video/${id}/`;
const netease = (id: number) => `https://music.163.com/song?id=${id}`;

export const tracks: Track[] = [
  { title: '告死鸟', artist: '三无Marblue · 翻唱', cover: deathBird, url: apple(6816852907, 'tw') },
  { title: '野人', artist: '孟维来', cover: wildling, url: apple(1758404766) },
  { title: '山雀', artist: '万能青年旅店', cover: sparrow, url: apple(1545535009) },
  { title: '杀死那个石家庄人', artist: '万能青年旅店', cover: omnipotent, url: apple(1538548895) },
  { title: '荒唐谣', artist: 'DOUDOU', cover: absurdBallad, url: netease(3368793123) },
  { title: '南三环东路', artist: 'DOUDOU', cover: southRing, url: apple(1691452349) },
  { title: '安和桥', artist: '宋冬野', cover: anheBridge, url: netease(27646205) },
  { title: '我用什么把你留住 · 博尔赫斯英文诗歌填词', artist: '时光罅隙间 · Suno AI 演唱', cover: borges, url: bilibili('BV1oCdcBME3g') },
  { title: 'Time Machine', artist: 'mj apanay feat. Aren Park', cover: timeMachine, url: bilibili('BV1cM6oYKEZC') },
  { title: '恶魔之子 · 悪魔の子', artist: 'ヒグチアイ', cover: akuma, url: apple(1601391184, 'jp') },
  { title: '我曾想一了百了', artist: '中島美嘉', cover: reason, url: apple(1535532901, 'jp') },
  { title: '我的战争 · 僕の戦争', artist: '神聖かまってちゃん', cover: myWar, url: apple(1552682825, 'jp') },
  { title: '冬之花 · 冬の花', artist: '宮本浩次', cover: winterFlower, url: apple(1451684198, 'jp') },
  { title: 'Carmen · 卡门', artist: 'Marcin', cover: carmen, url: bilibili('BV1Gy421z7gn') },
  { title: '志铭', artist: '犬儒乐队', cover: cynic, url: apple(1826947053) },
  { title: '给我', artist: '犬儒乐队', cover: atrium, url: netease(2745413584) },
  { title: '皮囊', artist: '犬儒乐队', cover: cynic, url: apple(1826947056) },
  { title: '山海', artist: '草东没有派对', cover: servile, url: apple(1676736010) },
  { title: 'Hotel California', artist: 'Eagles', cover: hotelCalifornia, url: apple(635770202) },
  { title: 'Young and Beautiful', artist: 'Lana Del Rey', cover: gatsby, url: apple(1440857081) },
  { title: 'Gasoline', artist: 'Halsey', cover: badlands, url: apple(1440827791) },
  { title: 'Duvet', artist: 'bôa', cover: twilight, url: apple(1596227762) },
  { title: 'Fame is a Gun', artist: 'Addison Rae', cover: addison, url: apple(1809015879) },
  { title: 'Cry For Me', artist: 'Michita feat. Ami', cover: pureness, url: apple(675919330) },
  { title: 'Echoes from the Depth', artist: '张闻兮Wency', cover: echoes, url: apple(1841846003) },
  { title: '虚拟', artist: '陈粒', cover: littleDream, url: apple(1421693767) },
  { title: '小半', artist: '陈粒', cover: littleDream, url: apple(1421693331) },
  { title: 'Небо', artist: 'SadSvit', cover: nebo, url: bilibili('BV1ra4y1X7eZ') },
  { title: 'манго нектар', artist: 'Corn Wave', cover: oldReleases, url: bilibili('BV1si1kYEEMh') },
  { title: 'Клетка', artist: 'Молчат Дома', cover: etazhi, url: bilibili('BV1cJ4m1s7zz') },
  { title: '马', artist: 'DOUDOU', cover: ma, url: apple(1847357172) },
  { title: '嗵嗵', artist: 'DOUDOU', cover: tongTong, url: apple(1791963830) },
  { title: 'Satisfied', artist: 'Renée Elise Goldsberry & Original Broadway Cast of Hamilton', cover: hamilton, url: apple(1025212459) },
  { title: 'Alexander Hamilton', artist: 'Original Broadway Cast of Hamilton', cover: hamilton, url: apple(1025212395) },
  { title: 'One Last Kiss', artist: 'Hikaru Utada', cover: oneLastKiss, url: apple(1542953977) },
  { title: 'Merry Christmas Mr. Lawrence', artist: 'Ryuichi Sakamoto', cover: merryChristmas, url: apple(1500818105) },
];

export const openingTrack = tracks.findIndex(track => track.cover === twilight);
