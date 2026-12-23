/** The towns of the Wuhan campaign. Japanese papers of the time wrote them with the same signs. */
export const CHINA: Record<string, string> = Object.fromEntries(
  `Shanghai 上海,Nantung 南通,Kiangyin 江陰,Soochow 蘇州,Wusih 無錫,Changchow 常州,Chinkiang 鎮江,Yangchow 揚州,Nanking 南京,
Pukow 浦口,Chuhsien 滁縣,Wuhu 蕪湖,Kashing 嘉興,Huchow 湖州,Hangchow 杭州,Ningpo 寧波,Shaohing 紹興,Kinhwa 金華,Chuchow 衢州,
Shangjao 上饒,Kwangteh 廣德,Suancheng 宣城,Hweichow 徽州,Kweichi 貴池,Anking 安慶,Matang 馬當,Pengtseh 彭澤,Hukow 湖口,
Kiukiang 九江,Sintze 星子,Teian 德安,Yungsiu 永修,Nanchang 南昌,Juichang 瑞昌,Wuning 武寧,Yangsin 陽新,Tayeh 大冶,
Hwangshihkang 黃石港,Sienning 咸寧,Tungshan 通山,Puchi 蒲圻,Yochow 岳州,Changsha 長沙,Kaoan 高安,Wuchang 武昌,Hankow 漢口,
Hwangpei 黃陂,Siaokan 孝感,Hwangkang 黃岡,Kichun 蘄春,Tienkiachen 田家鎮,Wusueh 武穴,Kwangtsi 廣濟,Hwangmei 黃梅,Susung 宿松,
Taihu 太湖,Tsienshan 潛山,Tungcheng 桐城,Shucheng 舒城,Hofei 合肥,Luan 六安,Hwoshan 霍山,Kushih 固始,Shangcheng 商城,
Macheng 麻城,Hwangan 黃安,Hwangchwan 潢川,Losan 羅山,Sinyang 信陽,Kwangshui 廣水,Hwayuan 花園,Suihsien 隨縣`
    .split(/,\s*/)
    .map((t) => t.split(" ")),
);
